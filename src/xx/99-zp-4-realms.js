// 99-zp-4-realms.js — 桑榆（引氣）、石滿倉（坊市攤主）、葛藤婆（萬骨洞採藥人）、范小滿（同期對手），以及每人一條短支線
//   名冊與互動引擎在 99-zp-1-people.js；這裡只用它的 add() 與選單延伸 n.more(add_, n)。
//   存檔：共用 people 的每日表 SV.d（換日清空），范小滿的勝負另記在 people.fan = { l 我負, br 突破次數 }，我勝記在 people.w。
const XX = window.XX; if (!XX || !XX.people || !XX.saga) return;
const PE = XX.people, G = XX.saga, TL = XX.townLife, C = XX.combat, PL = XX.player, ES = XX.enemySys, P = S.player;
const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null), SV = () => PE.state;
const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } }, save = () => { try { XX.save.set('people', SV()); } catch (e) { /* storage */ } };
const iname = i => (TL.items[i] ? TL.items[i].name : i), pick = a => a[(Math.random() * a.length) | 0];
const dayKey = () => { const d = new Date(); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };             // 與 99-zp-1 的 today() 相同
const today = () => { const v = SV(), k = dayKey(); if (!(v.day >= k && v.day <= k + 1)) { v.day = k; v.d = {}; save(); } return v.d; };
const bye = { label: '告辭', leave: true, act: () => null }, back = n => ({ label: '說別的', act: () => PE.menu(n) });
const D = (n, text, choices, why) => ({ id: 'ppl', seal: n.name[0], name: n.name, title: n.title, text, choices: (choices || []).concat([back(n), bye]), why });
const live = (o, k, get) => Object.defineProperty(o, k, { get, configurable: true, enumerable: true });                  // 每次讀取才算的欄位
const items = l => l.filter(e => TL.items[e[0]]);
const immR = () => { const r = RLM(), s = r && r.state(); return s && s.i ? s.i.r : 0; };                                  // 0 未引氣・4 煉氣・5 築基・6 金丹・7 元嬰

// =====================================================================================================
// 1. 桑榆：洗靈池邊的引氣師姐
// =====================================================================================================
const HINT = [
  [/拜入雲夢宗/, '「先拜入山門。池子認衣裳，我也認。」'],
  [/引氣訣/, '「《雲夢引氣訣》入門那天就會傳你。沒有的話，回去翻翻你的行囊和心法。」'],
  [/武道後天境/, '「身子還是凡胎，靈氣進來沒地方站。先把內力練出來，破了後天再來。」'],
  [/機緣/, '「機緣四選一：站在這池邊、一瓶寒潭的靈泉水、一枚開脈通玄靈丹，或一顆龍血朱果。人都站在這兒了，水是現成的。」'],
  [/內力一口/, '「先養出第一口內力。學了吐納心法，坐下來，別急著站起來。」'],
  [/級以上|級修為/, '「等級還差一截。打坐、除妖、替人跑腿，都算修行。真的，我連掃地都算。」'],
  [/服用.*築基丹/, '「築基丹要四味主藥，都長在青州的秘境裡。湊齊了，煉丹的師傅會替你開爐。」'],
  [/服用/, '「這一關要丹藥墊著。我這裡只有水，丹藥的事去問懂爐火的人。」'],
  [/將滿/, '「氣還沒養滿。空著肚子過關，十個有九個哭著回來。」']
];
function advise(n) {
  const R = RLM(); if (!R) return D(n, '「今天池面起霧，我看不清楚你。晚點再來。」');
  const s = R.state(), r = s.i ? s.i.r : 0, id = !s.i ? (s.m.r === 0 ? 'T1' : 'T4') : ({ 4: 'T5', 5: 'T6', 6: 'T7' })[r];
  if (!id) return D(n, '桑榆看了你很久，把手裡的水瓢遞過來。「我能教的都在你前面了。你來替我舀水吧，我坐著看。」');
  const c = R.can(id), miss = c.reqs.filter(q => !q[1]), head = { T1: '「你想引氣，可是身上連一口內力都還站不穩。先過後天這一關。」', T4: '「引氣入體，就是請靈氣來家裡坐。家裡要乾淨，門要開，還得有人帶路。」', T5: '「煉氣是把水引進來，築基是給它挖個池。池子挖淺了，日後要漏。」', T6: '「築基往上，要把一池水煉成一粒丹。別問我什麼感覺，我也是聽說的。」', T7: '「金丹裂開，裡面走出一個你。宗門裡走到這一步的，兩隻手數得完。」' }[id];
  const tips = [], out = miss.some(q => /拜入/.test(q[0])); for (const q of miss) { if (out && /引氣訣/.test(q[0])) continue; const h = HINT.find(x => x[0].test(q[0])); if (h && tips.indexOf(h[1]) < 0) tips.push(h[1]); }
  const cd = [[R.luan(), '內息紊亂'], [R.nichong(), '靈氣逆衝'], [s.cd.brk || 0, '上回衝關剛過']].find(x => x[0] > 0 && !(x[1] === '上回衝關剛過' && id === 'T4'));
  const t = [head, '【' + c.target + '】\n' + c.reqs.map(q => (q[1] ? '✓ ' : '○ ') + q[0].replace(/([期境])(\d)/, '$1 $2')).join('\n')];
  if (!miss.length) t.push('條件齊了，此刻成算約 ' + c.chance + '%。' + (cd ? '「不過你' + cd[1] + '，先坐一會兒，氣順了再去。」' : '「開角色面板（B），看『境界』那一頁。去吧，我在這裡替你數呼吸。」')); else t.push(tips.slice(0, 2).join('\n'));
  if (s.i && R.nearPool && R.nearPool()) t.push('在這池邊打坐，此刻靈氣是平地的 ' + (Math.round(R.lingConc() * 10) / 10) + ' 倍。');
  return D(n, t.join('\n\n'));
}
const BLESS = 600;                                 // 秒；與青蓮道心草同一個效果（realm.flags.medMulT：打坐修煉 ×1.5）
function gather(n) {
  const R = RLM(), d = today(); if (!R || d.juqi) return PE.menu(n);
  const f = R.state().flags; d.juqi = 1; f.medMulT = Math.max(+f.medMulT || 0, BLESS); R.save(true); save(); G.addBond(n.name, null, 'help');
  try { XX.fx.pillar({ x: P.x, y: P.y, z: P.z, r: 1.2, taper: .6, h: 5, style: 0, element: 'water', dur: 1.4, a: .8 }); } catch (e) { /* fx */ }
  toast('聚氣：十分鐘內打坐，修為進境 ×1.5');
  return D(n, '她舀起一瓢池水，往你頭頂輕輕一傾。水沒有落下來，化成一圈薄霧，繞著你轉。\n\n「十分鐘。趕快找個地方坐下，別拿去跑步。」\n\n聚氣：十分鐘內打坐所得的內力與仙道修為 ×1.5。每日一次。');
}
const sang = PE.add('桑榆', '引氣師姐', 'woman,young,sect,palegreen', [30.3, 22.6, -1.6], [
  '「水往低處流，氣往靜處走。你先別動。……好，現在它不怕你了。」',
  '「有人問我，靈氣是什麼味道。像剛下過雨，又像忘了關的灶。」',
  '「我引氣那年，在池邊坐了四十九天。第五十天，掉進去了。就成了。」',
  () => (immR() ? '「你身上有水聲了。別人聽不見，我聽得見。」' : '「你還差一口氣。不是罵人，是真的只差一口氣。」'),
  '「玉衡不許人餵池子裡的魚。池子裡根本沒有魚。我沒告訴她。」'
], { zone: '洗靈池', svc: '引氣、聚氣', er: ['mat', 'find', 'letter'], erMat: [['honeysuckle', 4], ['mint', 4], ['herb', 6]], like: ['lingquan', 'mint', 'crop_peach'], thanks: '「這個好。水聽了都要笑的。」',
  teach: ['「吸氣的時候想著遠處，吐氣的時候想著腳底。中間那一下，什麼都別想。」', '「你的氣走得太快。它又不趕路，你催它做什麼？」', '「手放鬆。靈氣不是抓來的，是它自己覺得你這裡舒服。」'],
  more(add) {
    const R = RLM(), s = R && R.state(), left = s ? +s.flags.medMulT || 0 : 0, d = today(), no = !s || !(s.i || s.xf.tuna);
    add('我還差什麼？', () => advise(sang), { pri: true });
    add('請替我聚氣', () => gather(sang), { note: left > 0 ? '還有 ' + Math.ceil(left / 60) + ' 分' : '每日一次', disabled: !!d.juqi || no || left > 0, reason: d.juqi ? '今日已聚過' : no ? '要先學會吐納心法' : '身上靈氣未散' });
  }
});

// =====================================================================================================
// 2. 石滿倉：青溪坊市的散修攤主，賣清茶，收獸材，愛聽人殺價
// =====================================================================================================
const STOCK = [['qingcha', 6], ['ration', 3], ['mint', 4], ['it_43', 14], ['it_44', 11], ['it_aura_talisman', 24], ['pill_12', 42]];
const HIDES = [['wolfFang', 10, 12], ['boarHide', 11, 10], ['spiderSilk', 12, 10], ['foxPelt', 18, 5]];
const NEWBUY = [['craneFeather', 24, 8], ['turtlePlate', 60, 3]];                                    // 新妖物的材料：道具存在才收
const worth = (id, base) => { const s = TL.items[id] && TL.items[id].sell; return s > 0 ? Math.max(1, Math.round(s * 1.2)) : base; };
const hg = () => today().hg | 0;                  // 今日殺價結果：價錢的百分比（0 = 還沒談）
function haggle(n) {
  const d = today(); if (d.hg) return PE.menu(n); const b = Math.min(.15, PE.bond(n.name) * .002);
  const end = (pc, t) => { today().hg = pc; save(); G.addBond(n.name, null, 'game'); return D(n, t + '\n\n' + (pc < 100 ? '今日在他攤上買東西，價錢打 ' + (pc % 10 ? pc : pc / 10) + ' 折。' : pc > 100 ? '今日在他攤上買東西，貴一成。明日他就忘了。' : '今日照原價。'), [{ label: '看看貨', pri: true, act: () => PE.by[n.name].shopDlg() }]); };
  return D(n, '石滿倉把袖子一捲，眼睛都亮了。「來，殺價！我等這句話等了一早上。先說好，一天只談一回，談定了不許反悔。」', [
    { label: '「前面那攤只賣一半。」', note: '六成把握', act: () => (Math.random() < .6 + b ? end(88, '「前面那攤？那是我表弟！」他捶了一下桌子，「……行，不能輸給他。」') : end(100, '「前面那攤賣的是石頭，道友。石頭當然便宜。」')) },
    { label: '「我天天來，算熟一點。」', note: '穩當', act: () => end(94, '「這話我愛聽。」他想了想，「不過你昨天沒來。扣一點。」') },
    { label: '放下東西，轉身就走', note: '四成把握', act: () => (Math.random() < .42 + b ? end(80, '你走出七步，身後傳來一聲長嘆。「回來回來回來！本錢給你，本錢！」') : end(110, '你走出七步，沒有人叫你。又走了七步，你自己走回來了。「想通了？」他笑得很和氣，「漲價了。」')) }
  ]);
}
const shi = PE.add('石滿倉', '散修攤主', 'man,portly,ochre,cap,backpack', '@qz_market', [
  '「我爹給我取名滿倉。我這輩子最滿的一次，是下雨天，倉裡滿的是水。」',
  '「散修沒有宗門，沒有師父，沒有月俸。也沒有人叫我早起。算下來，不虧。」',
  '「清茶，正經的清茶！喝了不會變強，但會比較不想罵人。」',
  () => (TL.items.craneFeather ? '「鏡月湖起霧的時候，霧裡有鶴。羽毛我收，價錢好說。別問我怎麼知道，我的帽子就是被牠叼走的。」' : '「妖物的皮、牙、絲，我都收。別拿石頭來，上回那個人哭了半天，我才發現他是真的不認得。」'),
  '「貨比三家是對的。比完了記得回來，我把凳子給你留著。」'
], { yaw: 0, off: [-2.1, -6.5], svc: '殺價', er: ['parcel', 'mat', 'letter'], erMat: [['mint', 4], ['boarHide', 3], ['spiderSilk', 3]], like: ['crop_rice', 'hareMeat', 'antiqueCoin'], thanks: '「給我的？不要錢的？」他反覆看了三遍，「……我先收著，你別反悔。」',
  shop: STOCK, buy: HIDES, shopSay: '「看，隨便看。摸壞了才要錢。」',
  more(add) { add('談談價錢', () => haggle(shi), { note: hg() ? '今日已談定' : '每日一次', disabled: hg() > 0, reason: '一天只談一回' }); }
});
shi.listed = () => items(STOCK); shi.haggle = .8;      // 沒談價錢時的定價；最低談到八折（98-prices.js 用）
live(shi, 'shop', () => { const k = hg() || 100; return items(STOCK).map(e => [e[0], Math.max(1, Math.round(e[1] * k / 100))]); });
live(shi, 'buy', () => HIDES.concat(items(NEWBUY).map(e => [e[0], worth(e[0], e[1]), e[2]])));
shi.shopDlg = () => PE.shop(shi);
{ // 腳邊的貨箱：跟著他的人像一起出現、一起收起
  let box = null, tk = 0; const F = ES.figures;
  XX.reg('tick', function shiBox(dt) {
    if ((tk -= dt) > 0) return; tk = .6; const f = shi.fig; if (!!f === !!box) return;
    try {
      if (f) { box = ES.figure({ T: { model: 'chest', hover: 0, far: 60 }, x: f.x + .15, y: f.y, z: f.z + 1.05, yaw: 0, r: .4, h: .6, sc: 1.15, glow: 0 }); F.push(box); }
      else { box.dead = box.hide = true; const i = F.indexOf(box); if (i >= 0) F.splice(i, 1); box = null; }
    } catch (e) { XX.logErr('people.shiBox', e); tk = 60; }
  }, 'shiBox');
}

// =====================================================================================================
// 3. 葛藤婆：陰煞萬骨洞口的採藥人，收千足囊，會拔毒
// =====================================================================================================
const SAC = 'tr_34', CENTI = 'qz_ink_centipede', VENOM = ['poison', 'gu_parasite'];
const venom = () => (PL.statuses || []).filter(s => VENOM.indexOf(s.id) >= 0);
function draw(n) {
  for (const id of VENOM) while (venom().some(s => s.id === id)) if (!C.removeStatus(PL, id)) break;
  try { XX.fx.burst(P.x, P.y + 1.1, P.z, 1.3, 'wood', .8); } catch (e) { /* fx */ }
  toast('毒已拔盡'); return D(n, '她捏住你的虎口，指甲一掐，擠出三滴黑血。快得你來不及喊疼。\n\n「毒這個東西，欺生。它認得我，看見我就跑。」');
}
const warn = n => D(n, '「牠有百來隻腳，卻偏偏愛走地底下。」葛藤婆用拐杖在地上敲了三下，「記住三件事。」\n\n「一，地上忽然鼓起一道土，別看，走。牠就在底下。」\n「二，牠鑽出來那一口最狠，咬空了就要喘。喘的時候再打。」\n「三，中了毒別硬撐。回來找我，不收錢。棺材才收錢。」');
const ge = PE.add('葛藤婆', '採藥人', 'woman,old,green,headscarf,basket,staff', '@qz_bone_cave', [
  '「洞裡的藥最好。好藥都長在沒人敢去的地方，人也是這樣。」',
  '「我八十三了。牠們嫌我老，不咬。」她想了想，「也咬過一回，後來牠病了三天。」',
  '「前頭是萬骨洞。進去的人，先跟我說一聲名字。……不是咒你，是好找。」',
  '「千足囊別用手捏。上回有個後生捏了，現在他吃飯都用左手。」',
  () => (ES.types[CENTI] ? '「墨蚣出沒的地方，石頭都是黑的。你低頭看看，自己踩的是什麼顏色。」' : '「蜘蛛結網，是等人。等人的東西，你別讓牠等到。」')
], { yaw: .5, off: [-0.7, -2.4], svc: '拔毒', night: 1 /* 不當別人送信的收件人：洞口太遠也太險 */, er: ['mat', 'find'], erMat: [['herb', 8], ['honeysuckle', 5], ['toadVenom', 3]], like: ['qingcha', 'tr_02', 'crop_yam'], thanks: '「懂事。」她把東西塞進藥簍最底下，那是放好藥的位置。',
  heal: 10, healSay: '「藥很苦。苦就對了，甜的是她們拿來騙小孩的。好了，站起來走兩步。」',
  shop: [['pill_11', 14], ['pill_12', 42]], shopSay: '「洞口的價，不比城裡貴。死人不會回頭買藥，我得讓你們活著。」', buy: [[SAC, 44, 6]],
  swap: [[SAC, 1, 'pill_11', 4, 3], [SAC, 2, 'pill_14', 1, 2]], swapSay: '「毒囊給我，藥給你。以毒換藥，這買賣我做了六十年。」',
  more(add) {
    const v = venom().length;
    add('替我拔毒', () => draw(ge), { note: '免費', pri: v > 0, disabled: !v, reason: '你身上沒有毒' });
    if (ES.types[CENTI]) add('怎麼防墨蚣？', () => warn(ge));
  }
});

// =====================================================================================================
// 4. 范小滿：同期入門的對手。境界跟著玩家走，每日、每次突破輪流領先
// =====================================================================================================
const FN = () => { const v = SV(); if (!v.fan || typeof v.fan !== 'object') v.fan = { l: 0, br: 0 }; return v.fan; };
const mix = h => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const ahead = () => ((dayNo() + (FN().br | 0)) & 1) === 1;                                            // 今日誰領先
const rel = () => { const u = mix(dayNo() * 31 + (FN().br | 0)) % 1000 / 1000; return Math.round((ahead() ? 1.03 + u * .07 : .89 + u * .07) * 100) / 100; };   // 難度：領先 1.03–1.10、落後 .89–.96
function fanRealm() {                              // 顯示用的境界：由玩家主要道途的進度乘上今日強弱換算
  const R = RLM(); if (!R) return ''; const s = R.state(), k = rel();
  if (!s.i) return R.label(Math.max(1, R.P() * k)).full;
  const RT = R.realms; let r = s.i.r, lv = s.i.lv + Math.round((k - 1) * 60);                                                     // 前後差不過十級
  if (lv < 1 && r > 4) { r--; lv += (s.i.hist && s.i.hist[r - 4]) || RT[r].max; }                                                // 你剛破關，他還在上一境的尾巴
  return RT[r].name + ' ' + Math.max(1, Math.min(R.xCap(r), lv)) + ' 級';
}
const score = () => ({ w: SV().w[fan.id] | 0, l: FN().l | 0 });
const ERA = {
  0: ['「我們同一天進山門，你排我前面。就前面一個。我記到現在。」', '「引氣？我快了。真的快了。昨晚肚子裡響了一聲，不是餓。」', '「你要是先入了仙途，得回頭告訴我是什麼滋味。說詳細一點，不許裝。」'],
  4: ['「煉氣期怎麼還要掃地？我以為會飛就不用掃了。」', '「我試過用靈氣沖茶。茶是熱了，杯子也沒了。」', '「聽說黑風礦洞有會揮鐵拳的猿猴。你去不去？我先說，我可不是怕。」'],
  5: ['「築基了，飯量反而變大。賀師傅看見我就把鍋蓋蓋上。」', '「以前我們在擂台底下看人打。現在換別人看我們，我連鼻子都不敢抓。」', '「地基打好了，接下來蓋幾層？你蓋幾層，我就多蓋一層。」'],
  6: ['「金丹在肚子裡轉的時候，你睡得著嗎？我睡不著，老想數它轉了幾圈。」', '「有師弟叫我前輩。我回頭看了兩次，才知道是叫我。」', '「我們是不是該穩重一點？……好了，穩重完了。來打一場。」'],
  7: ['「元嬰長得跟我一模一樣，還學我說話。我終於知道你以前有多煩。」', '「山門前那塊會響的石板還在。我去踩了一下。你也去踩一下吧。」', '「當年一起進門的人，剩下還天天見面的，就你一個。所以你不許停。」']
};
const era = i => () => { const r = immR(); return ERA[ERA[r] ? r : r > 7 ? 7 : 0][i]; };
const scoreLine = () => {
  const { w, l } = score(), d = w - l; if (!w && !l) return '「我們還沒正經打過一場。你是不是在躲我？我沒有在躲你。」';
  if (d >= 5) return '「你贏了我 ' + w + ' 次。我都記著，本子快寫滿了。等寫滿那天，就輪到我了。」'; if (d > 0) return '「' + w + ' 比 ' + l + '，你多一點。一點而已，風大一點就沒了。」';
  if (d === 0) return '「' + w + ' 比 ' + l + '，平手。今晚我一定睡不好，你也別想睡好。」'; if (d > -5) return '「我 ' + l + '，你 ' + w + '。我沒有得意。嘴角？那是曬的。」'; return '「' + l + ' 比 ' + w + '。……你最近是不是沒吃飽？要不要我讓你一隻手？左手，右手不行。」';
};
const turnLine = () => (ahead() ? '「今天我好像比你快了一點。別急著追，讓我高興到晚上。」' : '「你又往前走了是不是？我就說早上右眼皮跳。等著，我追給你看。」');
const YL = { 0: '不算不算！我鞋帶鬆了！……好吧，算。', 4: '你哪裡來這麼多靈氣？借我一點不行嗎？', 5: '地基沒歪，是你太硬。這場記你的。', 6: '金丹都給你震得停了一下。真的，它停了一下。', 7: '元嬰說不服，我說服。聽我的。' };
const WN = { 0: '贏了！你看見了沒？有沒有人看見？', 4: '承讓！我可以把這場寫在信裡寄回家嗎？', 5: '這場我贏得很穩重。心裡其實在跳。', 6: '前輩贏了。對，我說的是我。', 7: '走吧，輸的請吃麵。賀師傅的鍋還在。' };
const eraOf = T => { const r = immR(); return T[r > 7 ? 7 : T[r] ? r : 0]; };
const fan = PE.add('范小滿', '同期弟子', 'man,young,sect,sword', [11.8, -9.4, -2.7], [era(0), scoreLine, era(1), turnLine, era(2)], {
  zone: '廣場', duel: [1, 'sw', [50, 150]], pal: 1, er: ['kill', 'mat', 'find'], erMat: [['wolfFang', 3], ['mt_sand', 3]], like: ['ration', 'hareMeat', 'it_43'], thanks: '「你怎麼知道我愛這個？……你是不是也愛？那一人一半。」',
  more(add) { const c = score(); add('比比誰走得遠', () => compare(), { note: c.w + ' 勝 ' + c.l + ' 敗' }); }
});
fan.realm = fanRealm;
live(fan, 'duel', () => [rel(), 'sw', [50, 150], '來！今天誰輸，誰洗三天碗。']);
{ // 對戰資料：97-spar 每次開打才讀 rel / 台詞 / 招式
  const d = PE.duelDef(fan), K = (XX.route && XX.route.life && XX.route.life.kits) || {}, base = d.moves, more = base.concat((K.jn || []).filter(a => !a.ph).slice(0, 1));
  live(d, 'rel', rel); live(d, 'yl', () => eraOf(YL)); live(d, 'win', () => eraOf(WN)); live(d, 'moves', () => (immR() >= 5 ? more : base)); live(d, 'ch', () => fan.duel[3]);
}
function compare() {
  const R = RLM(), c = score(), t = R ? R.track(R.primary()) : null, me = R ? (R.state().i ? R.realms[R.state().i.r].name + ' ' + R.state().i.lv + ' 級' : R.label(R.P()).full) : '';
  return D(fan, (ahead() ? '范小滿挺起胸膛，等你先開口。' : '范小滿偷偷踮了踮腳，好像這樣境界也會高一點。') + '\n\n你：' + me + '\n范小滿：' + fanRealm() + '\n比試：你勝 ' + c.w + ' 場，他勝 ' + c.l + ' 場\n\n' + (ahead() ? '「看吧，今天我在前面。你突破一次，說不定就換人了。」' : '「別笑。明天太陽一出來，誰在前面還不一定。」'), [{ label: '那就打一場', pri: true, disabled: XX.spar.busy(), act: () => PE.duelDlg(fan) }]);
}
XX.on('sparLose', id => { if (id === fan.id) { FN().l++; save(); } });
XX.on('breakthrough', (id, ok) => { if (ok) { FN().br = (FN().br | 0) + 1; save(); } });

// =====================================================================================================
// 5. 支線：每人一條
// =====================================================================================================
const { T, L, K, G: GA, D: DU, R: QZ, I, side } = G.dsl, bd = (n, v) => ({ bond: { [n]: v } });
const Sd = (id, name, giver, offer, steps, rw, o) => { const q = side('p_' + id, name, '同道中人', null, giver, offer, steps, rw, Object.assign({ early: 1 }, o)); if (PE.tales) PE.tales.push(q.id); return q; };
const typed = (want, alt, n, near, name, altName, o) => {         // 指定妖物；此版沒有這種妖物時改算舊有的
  const st = Object.assign(K('*', n, ''), { near }, o); live(st, 'types', () => [ES.types[want] ? want : alt]);
  live(st, 't', () => '擊敗' + (ES.types[want] ? name : altName) + ' ' + n + ' 隻'); return st;
};
const mob = (want, a, b) => (ES.types[want] ? a : b);

Sd('r1', '聽水', '桑榆', ['「別人教引氣，先教呼吸。我先教耳朵。」桑榆把水瓢倒扣在石欄上，「靈氣走過水面會有聲音。你聽得見它，它才肯跟你回家。」', '「去三個地方，聽三種水。回來告訴我，哪一種最吵。」'], [
  L('去三處水邊靜聽', [['spiritpool', '洗靈池的水聲', '你蹲下來。起先什麼也沒有，接著有很細的一聲，像有人在水底翻書。'], ['lake_yu', '碧玉湖的水聲', '湖很大，水聲卻很小，一下一下地拍著石頭。你忽然發現，自己的心跳也慢了下來。'], ['coldpool', '寒潭的水聲', '寒潭沒有聲音。你等了很久，才聽見自己吐出的那口氣，落在水面上，叮的一下。']]),
  QZ('桑榆', '把聽見的說給桑榆聽', [['「哪一種最吵？」', ['我自己', '碧玉湖', '洗靈池'], 0, '「對。去的人都說湖吵，只有靜下來的人，才嫌自己吵。」'], ['「靈氣來了，你先做什麼？」', ['讓它自己進來', '一把抓住', '大聲喊人'], 0, '「嗯。它怕生。」'], ['「氣走到丹田，忽然不動了呢？」', ['等一等', '用力推', '換個姿勢'], 0, '「等。九成的難關，等一等就過了。剩下一成，再等一等。」']], { need: 2, win: '池面上浮起一點一點的光。桑榆沒有說話，用水瓢替你舀了一點。', lose: '「不急。水又不會跑。」' }),
  T('桑榆', '她要還你一瓢水', ['「我剛入門時，也有人這樣教我。她後來下山了，沒說去哪裡。」桑榆把瓢裡的光倒進一隻小瓶，「她說，學會了，就再教一個人。」', '「你是我教的第十七個。前面十六個，有十五個掉進池裡。」'], '收下小瓶', [['「還有一個呢？」', '「還有一個是我。我掉了兩次。」', bd('桑榆', 12)], ['「以後我也教人聽水。」', '她笑了起來，眼睛彎得像池邊的石欄。「那就是第十八個了。」', bd('桑榆', 14)]])
], { st: 90, exp: 12, items: { lingquan: 1, pill_13: 2 } });

Sd('r2', '一壺舊帳', '石滿倉', ['「道友，幫我還個人情。」石滿倉從攤子底下搬出一壺茶，抱得像抱孩子，「我剛來青州那年，三天沒吃飯。橋頭有個說書的，請我喝了一碗茶。」', '「碼頭還有個船家，讓我在艙裡睡了一夜，也沒趕我。我說過，發了財就還。財是沒發，可茶，我現在有了。」'], [
  Object.assign(T('石滿倉', '領兩壺清茶', ['「兩壺，一人一壺。路上別喝，我秤過的。」他頓了頓，「……好吧，渴了可以喝一口。」'], '收好茶壺'), { rw: { items: { qingcha: 2 } } }),
  Object.assign(I('譚三娘', { qingcha: 1 }, '虹橋上，把清茶交給譚三娘', ['「石滿倉？」譚三娘合上扇子想了半天，「那個喝了一碗茶，把碗也舔乾淨的孩子？我還以為他回鄉了。」'], '把茶給她'), { cost: 10 }),
  Object.assign(I('韋大江', { qingcha: 1 }, '汴河碼頭，把清茶交給韋大江', ['「就他？那晚他睡在我艙裡，打呼打得魚都跑了。」韋大江掀開壺蓋聞了聞，忽然轉過身去看河，「……茶不錯。告訴他，艙還空著。」'], '把茶給他'), { cost: 10 }),
  T('石滿倉', '回去告訴他', ['「他們還記得我？」石滿倉手裡的算盤停了，「連我舔碗都記得？」', '他蹲到攤子後面去翻東西，翻了很久。出來的時候眼睛紅紅的，手裡什麼也沒拿。'], '陪他坐一會兒', [['「她說，碗不用還了。」', '「那不行。」他吸了吸鼻子，「碗錢另算。明天我自己去，我請她喝。」', { bond: { 石滿倉: 14, 譚三娘: 8 } }], ['「船家說，艙還空著。」', '「我現在有床了。」他說得很驕傲，隔了一會兒又小聲說，「……不過偶爾去睡一晚，也行。」', { bond: { 石滿倉: 14, 韋大江: 8 } }]])
], { st: 120, exp: 12, items: { qingcha: 3, pill_12: 1 } });

const centi = typed(CENTI, 'qz_corpse_spider', 4, 'qz_bone_cave', '百足墨蚣', '腐骨血蛛');
Sd('r3', '洞口的藥', '葛藤婆', () => ['「年輕人，腿腳好不好？」葛藤婆往山下指了指，「獵戶家後頭的白骨草熟了，就這兩天。過了，又要等一年。」', mob(CENTI, '「可是這幾天墨蚣老往洞外鑽，我得守著洞口，走不開。你替我採藥，順手再打掉幾條，藥分你一半。」', '「可是這幾天血蛛老往洞外爬，我得守著洞口，走不開。你替我採藥，順手再打掉幾隻，藥分你一半。」')], [
  GA('farm7', 4, '白骨草', '在山腳獵戶家附近採四株白骨草', { model: 'gherb', verb: '採' }), centi,
  T('葛藤婆', '回去見葛藤婆', () => ['葛藤婆把草藥一根一根排好，排到第四根，手停了。', '「夠了。三副藥，救三個。」她把藥包進油紙，' + mob(CENTI, '「山腳獵戶家的，前天踩到墨蚣。小的那個才五歲，還問我，那條黑黑的是不是龍。」', '「山腳獵戶家的，前天撞進蛛網裡。小的那個才五歲，還問我，那白白的是不是雪。」')], '藥包收好', [['「我順路送去。」', '「你認得路？……認得就好。跟他們說，是山上撿的，不要錢。說是我給的，他們又要殺雞。」', bd('葛藤婆', 14)], ['「您自己的手也在發黑。」', '她把手縮進袖子裡。「老毛病。藥不夠的時候，總得有人先試。」你把她的手拉出來，替她上了藥。她沒有再說話，也沒有抽回去。', bd('葛藤婆', 16)]])
], { st: 170, exp: 18, items: { pill_14: 1, pill_11: 3 } }, { when: () => { const R = RLM(); return !!R && R.P() >= 16; } });

const ape = typed('qz_ore_ape', 'qz_ore_spider', 5, 'qz_mine', '玄鐵礦猿', '玄鐵噬礦蛛', { mate: ['范小滿'] });
Sd('r4', '誰先到十', '范小滿', () => ['「來賭一把。」范小滿把劍往肩上一扛，' + mob('qz_ore_ape', '「黑風礦洞來了一群玄鐵礦猿，拳頭硬得像鐵砧。誰先打倒十隻，誰就是同期第一。」', '「黑風礦洞的噬礦蛛又下崽了，牙口好得能啃鐵。誰先打倒十隻，誰就是同期第一。」'), '「要是沒有十隻呢？」你問。「那就先到先得。」他已經在綁鞋帶了，「走，我跟你一起去。別誤會，是監督你，怕你多報。」'], [
  ape, DU('qz_mine', '范小滿', '數目對不上，打一場定輸贏', { say: '「我說我三隻，你說你三隻，牠們總共才五隻！打一場，贏的說了算！」', mate: [] }),
  T('范小滿', '回宗門跟范小滿算帳', () => ['「你贏了。」范小滿坐在石階上，把一塊' + mob('qz_ore_ape', '從猿臂上掉下來的玄鐵', '礦洞裡撿的玄鐵') + '拋來拋去，「可是我也沒輸。我想過了，最後那隻，是我們一起打的。」', '「一隻算半隻，你兩隻半，我兩隻半。平手。」他掰著手指算了三遍，「……我沒算錯吧？」'], '收好玄鐵', [['「沒算錯，平手。」', '「就是嘛！」他跳起來，把玄鐵塞給你，「這個你拿著。下回打十隻，偶數，好分。」', bd('范小滿', 16)], ['「擂台那場，是我贏。」', '「記得這麼清楚做什麼！」他嚷了一聲，過了一會兒，自己也笑了，「好，記你的。我本子上也寫了，寫得很小。」', bd('范小滿', 14)]])
], { st: 200, exp: 20, items: { tr_18: 1, mt_sand: 3 } }, { when: () => { const R = RLM(); return !!R && R.P() >= 12; } });
