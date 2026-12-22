// 99-qz-city.js — 青州城的人與事：城中居民、「青州疑雲」連續任務、支線、懸賞榜。
//   · 居民站在城內實際街道旁（座標為平原本地座標 u,v；世界 x = O.x − u, z = O.z + v），頭頂有名牌與任務記號（！可接　？可交）。
//   · 任務步驟：talk 交談 / look 查看地點 / kill 在某據點討伐 / duel 對決。進度存在 XX.ch2World.state.flags.qzc。
//   · 人在青州平原時，任務列顯示正在追蹤的城中任務（沒有就照舊顯示主線）；懸賞榜可切換追蹤、放棄。
//   API XX.qzCity { npcs, quests, state(), pos(id), available(), accept(id), advance(id), talkTo(id), look(id), debug… }
(() => {
  'use strict';
  const XX = window.XX;
  if (!XX || !XX.game) return;
  const QZ = XX.qingzhou, QM = XX.qingming, W2 = XX.ch2World, ES = XX.enemySys, C = XX.combat, TL = XX.townLife, PL = XX.player, P = S.player;
  if (!QZ || !QM || !W2 || !ES || !TL) { XX.logErr && XX.logErr('qzCity', new Error('qingzhou / qingming missing — 青州城任務 disabled')); return; }
  const RL = XX.route && XX.route.life, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const toast = m => { try { XX.ui.toast(m); } catch (e) { /* hud */ } };
  const banner = (a, b, k) => { try { XX.ui.banner(a, b, k); } catch (e) { /* hud */ } };
  const talk = d => { try { return XX.ui.talk(d); } catch (e) { XX.logErr('qzc.talk', e); return false; } };
  const RLM = () => (XX.realm && XX.realm.ready ? XX.realm : null);
  const pP = () => { const r = RLM(); return r ? r.P() : Math.max(1, (PL.lv | 0) / 3); };
  const iname = id => (TL.items && TL.items[id] ? TL.items[id].name : id);
  const stones = () => PL.stones | 0;
  const pay = n => { if (stones() < n) { toast('靈石不足（需 ' + n + '）。'); return false; } C.addStones(-n); return true; };

  // ---------------------------------------------------------------------------------------------
  // 1. places
  // ---------------------------------------------------------------------------------------------
  function freeAt(u, v, rMax, clear) {                 // nearest dry, open, level point to a local (u,v)
    const x0 = QM.O.x - u, z0 = QM.O.z + v;
    for (let k = 0; k < 120; k++) {
      const a = k * 2.39996, d = k ? .55 * Math.sqrt(k) * ((rMax || 6) / 6) : 0, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, y = hAt(x, z);
      if (QM.waterAt(x, z) || QM.blocked(x, z, y, .7) || QM.treeNear(x, z, clear || 1.8)) continue;
      if (Math.abs(hAt(x + .8, z) - hAt(x - .8, z)) > .9 || Math.abs(hAt(x, z + .8) - hAt(x, z - .8)) > .9) continue;
      return { x, z, y };
    }
    return { x: x0, z: z0, y: hAt(x0, z0) };
  }
  // at: [u, v] where they stand; to: [u, v] what they face
  const NPC = {
    han:  { name: '韓鎮', title: '東門守將', look: 'man,stocky,blue,headband,spear', at: [-151, 30], to: [-151, 20],
      idle: ['韓鎮：「東門卯時開、亥時閉。帶兵刃入城可以，拔出來就歸我管。」', '韓鎮：「護城河裡的魚別釣，知州大人養的。」'], after: '韓鎮：「韓某守了二十年門，頭一回有人從裡面把城救了。請——」' },
    tie:  { name: '鐵寒山', title: '州府總捕頭', look: 'man,black,topknot,sabre', at: [-194, 31], to: [-200, 24],
      idle: ['鐵寒山：「青州城十萬戶，州府捕快六十人。懸賞榜就在旁邊，手腳俐落的儘管揭。」', '鐵寒山：「仙師打架我們管不著；仙師在城裡打架，我們照管。」'], after: '鐵寒山：「無面客的卷宗已經封了。這城裡，往後有你一杯茶。」' },
    song: { name: '宋知白', title: '青州知州', look: 'man,indigo,gold,bun,fan', at: [-275, 31], to: [-270, 22],
      idle: ['宋知白：「凡人治凡人的城，仙人修仙人的道。兩不相擾，便是太平。」', '宋知白：「今年汴河水淺，漕糧遲了半月。唉，都是俗務，讓道友見笑。」'], after: '宋知白：「城中孩童如今又在巷口踢毽子了。這聲音，比什麼賀表都好聽。」' },
    liu:  { name: '柳半聞', title: '說書人', look: 'man,grey,bun,fan', at: [-222, 30], to: [-222, 20],
      idle: ['柳半聞：「話說那雲夢仙山，本不在天上——三千年前一劍斷脈，山根離地，這才有了雲上雲下、仙凡兩隔。」', '柳半聞：「諸位可知虹橋為何無柱？只因橋下鎮著一條老蛟，柱子一落，牠便醒了。信不信由你，茶錢照付。」', '柳半聞：「丹霞谷地火旺、鏡湖水寒，一南一北，正好是青州地脈的兩隻眼睛。」'], after: '柳半聞：「下一回，便說《雲夢客夜擒無面》！道友，您那一劍是左手還是右手？」' },
    qin:  { name: '秦娘子', title: '望虹樓掌櫃', look: 'woman,young,teal,bun,fan', at: [-241, 30], to: [-241, 20],
      idle: ['秦娘子：「望虹樓三層酒菜、兩層客房，樓上看得見虹橋。客官打尖還是住店？」'], svc: 'inn' },
    su:   { name: '蘇問梅', title: '杏林堂大夫', look: 'woman,young,white,topknot,fan', at: [-264, 52], to: [-268, 52],
      idle: ['蘇問梅：「凡人的病，仙丹未必治得好。我這兒的方子，倒是仙人也來抓。」'], svc: 'clinic' },
    lu:   { name: '魯大錘', title: '魯記鐵鋪', look: 'man,big,ochre,headband,staff', at: [-236, 76], to: [-236, 70],
      idle: ['魯大錘：「好鐵要三分火候七分力氣。你那把傢伙，拿來我敲兩下！」'], svc: 'smith' },
    lei:  { name: '雷振', title: '鎮遠鏢局總鏢頭', look: 'man,stocky,ochre,topknot,sabre', at: [-326, 8], to: [-331, 8],
      idle: ['雷振：「我鎮遠鏢局走青州八條道，唯獨不走雲上。沒路啊！」'] },
    dou:  { name: '阿豆', title: '巷口小乞兒', look: 'man,young,patched,bun', at: [-214, -26], to: [-214, -32], sc: .74,
      idle: ['阿豆：「大俠大俠，你會飛嗎？飛一個給我看！」', '阿豆：「這條巷子我最熟，連耗子洞通哪兒我都知道。」'], after: '阿豆：「小石頭他們都回來啦！我跟他們說，是我帶的路！」' },
    miao: { name: '清玄', title: '城隍廟廟祝', look: 'man,grey,topknot,staff', at: [-296, -33], to: [-300, -26],
      idle: ['清玄：「城隍爺管陰司，知州爺管陽間，貧道管掃地。」'], svc: 'temple' },
    mo:   { name: '墨留白', title: '雲遊畫師', look: 'man,young,white,strawhat,fan', at: [-9, 29], to: [0, 10],
      idle: ['墨留白：「一城煙火，三十里長卷。可惜我只有一雙眼，畫不全。」'], after: null },
    chen: { name: '老槳頭', title: '汴河船夫', look: 'man,patched,strawhat,staff', at: [38, 27], to: [38, 5],
      idle: ['老槳頭：「汴河打仙山腳下來，水是甜的。早些年啊，還能撈到仙人掉的釵子。」'], svc: 'boat' }
  };
  const BOARD = { at: [-206, 31.5], to: [-206, 20], name: '州府懸賞榜' };
  // things to look at: at (local) or region + off (metres from its arrival point)
  const SPOT = {
    alley:   { name: '北巷泥腳印', at: [-326, -60], text: '巷底積著黑泥，小小的腳印到牆根就斷了——像是被人從牆裡接走的。' },
    northwell: { name: '北門古井', at: [-272, -66], text: '井水發黑，湊近能聽見極深處有水聲奔流。井繩上勾著半片孩童的衣角。' },
    drain:   { name: '南門水竇', at: [-206, 142], text: '水竇的鐵柵被人從裡面鋸斷，斷口還新。黑水正一絲絲滲進護城河。' },
    altar:   { name: '地下河祭壇', region: 'qz_bone_cave', off: [7, 5], text: '白骨壘成的壇上供著一張空白的面皮。七個孩子蜷在壇後，昏睡未醒，氣息尚穩。\n\n你破去壇上禁制，喚來隨後趕到的捕快，將孩子們一一背出。' },
    view1:   { name: '虹橋之頂', at: [0, 0], text: '橋下千帆，橋上萬人。你把所見一一記在心裡。' },
    view2:   { name: '東門外官道', at: [-110, 28], text: '駝鈴、驢車、挑擔的腳夫，一齊湧向城門洞。' },
    view3:   { name: '鏡湖渡頭', at: [112, 156], text: '湖水如鏡，倒映著頭頂那片終年不散的雲。' },
    lamp1:   { name: '西南角長明燈', at: [-326, 110], text: '你添上燈油，火苗跳了一下，穩穩地亮了。' },
    lamp2:   { name: '北街長明燈', at: [-196, -64], text: '燈芯久未修剪。你剪去焦黑的一截，燈火復明。' },
    lamp3:   { name: '東南角長明燈', at: [-158, 76], text: '燈亮的那一刻，巷中陰風悄然止息。' },
    kite:    { name: '掛在竹竿上的紙鳶', at: [-370, -27], text: '一只紙糊的青鸞勾在竿頂。你提氣一躍，輕輕取了下來。' }
  };

  // ---------------------------------------------------------------------------------------------
  // 2. quests
  // ---------------------------------------------------------------------------------------------
  // rw: st 靈石, exp × 同境界擊殺修為, items
  const T = (npc, t, say, go) => ({ k: 'talk', npc, t, say, go });
  const L = (t, ...spots) => ({ k: 'look', t, spots });
  const K = (region, n, t) => ({ k: 'kill', region, n, t });
  const QUESTS = [
    { id: 'm1', main: 1, name: '入城登記', giver: 'han', offer: '韓鎮：「生面孔？雲上來的？近來城裡不太平，外客一律要到總捕頭那兒登記。沿大街往裡走，懸賞榜旁邊那位黑臉的就是。」',
      steps: [T('tie', '到懸賞榜旁找總捕頭鐵寒山登記', '鐵寒山上下打量你：「雲夢宗？好，總算來了個能打的。」\n\n他壓低聲音：「半個月，城裡丟了七個孩子。門沒出、牆沒翻，人就這麼沒了。」', '聽他說下去')], rw: { st: 60, exp: 3 } },
    { id: 'm2', main: 1, pre: 'm1', name: '失蹤的孩童', giver: 'tie', offer: '鐵寒山：「我的人把城翻遍了，一無所獲。倒是北街有個叫阿豆的小乞兒，說他看見過什麼，卻死活不肯跟官差講。你去試試。」',
      steps: [T('dou', '到北街找阿豆問話', '阿豆縮著脖子：「我講了你可別笑……那個人沒有臉！白白的一張，什麼都沒有。他在牆根一站，小石頭就跟著走了。」\n\n「北巷、北門古井、還有南門外的水竇，我都見過他。」', '記下三處地點'),
        L('查看無面人出沒之處', 'alley', 'northwell', 'drain'),
        T('tie', '把線索告訴鐵寒山', '鐵寒山臉色鐵青：「牆根、古井、水竇……他不走地面，走的是城底下的暗河！」\n\n「井水發黑，只怕也與他有關。這事得請蘇大夫看看。」', '交出衣角與黑水')], rw: { st: 120, exp: 6, items: { pill_12: 2 } } },
    { id: 'm3', main: 1, pre: 'm2', name: '井中黑水', giver: 'su', offer: '蘇問梅將黑水滴入銀盞，銀盞轉瞬發烏：「是攝魂散，聞久了便任人擺布。要解，得用鏡湖寒氣凝成的冰魄。」\n\n「湖邊精怪盤踞，尋常藥農不敢去。道友可願走一趟？」',
      steps: [K('qz_lake', 6, '在鏡月靈湖擊退精怪，收集冰魄'), T('su', '把冰魄帶回給蘇問梅', '蘇問梅將冰魄研入藥中，黑水漸漸轉清：「成了。我讓學徒送去各坊水井。」\n\n「有件事很怪——這攝魂散的方子，三十年前只有一個人會配。說書的柳先生，或許還記得他。」', '服下解藥')], rw: { st: 180, exp: 8, items: { pill_13: 2, pill_41: 1 } } },
    { id: 'm4', main: 1, pre: 'm3', name: '望虹樓舊話', giver: 'liu', offer: '柳半聞手中摺扇一頓：「……攝魂散？客官，這一回書，我三十年沒說過了。」\n\n「當年有個戲子，扮誰像誰，人稱千面郎。後來他練了邪功，把自己的臉也練沒了。最後見過他的，是汴河上的老槳頭。」',
      steps: [T('chen', '出東門過虹橋，到河邊找老槳頭', '老槳頭磕了磕煙桿：「沒臉的客人？載過。半夜上的船，不說話，只往東邊的山洞指。」\n\n「那洞叫萬骨洞，底下有條暗河，直通城裡。這三十年，我夜裡再也不撐船了。」', '謝過老槳頭'),
        T('tie', '回報鐵寒山', '鐵寒山一拳砸在榜上：「萬骨洞！難怪搜不到人！」', '主動請纓')], rw: { st: 120, exp: 5 } },
    { id: 'm5', main: 1, pre: 'm4', name: '地下暗河', giver: 'tie', offer: '鐵寒山：「萬骨洞裡盡是陰煞之物，我的人進去就是送死。你在前面開路，我帶人在後頭接應孩子。」',
      steps: [K('qz_bone_cave', 8, '肅清陰煞萬骨洞的邪物'), L('在洞口附近尋找祭壇', 'altar'), T('tie', '回城與鐵寒山會合', '鐵寒山眼眶發紅：「七個，一個不少。」\n\n「但那無面的不在洞裡。水路的弟兄來報，有個戴斗笠的正往汴河渡口去。他想坐船跑！」', '立刻去追')], rw: { st: 260, exp: 12, items: { pill_14: 1, mt_spirit: 1 } } },
    { id: 'm6', main: 1, pre: 'm5', name: '夜擒無面客', giver: 'tie', offer: '鐵寒山：「渡口已經封了，可我手下沒人攔得住他。道友，這最後一程，拜託了。」',
      steps: [{ k: 'duel', region: 'qz_east_sea', off: [6, 6], t: '到汴河渡口攔下無面客', foe: { name: '無面客', title: '千面郎', look: 'man,black,mask,daggers2', kit: 'mu', ch: '你看……我這張臉，像不像你？', yl: '原來……我還記得自己的樣子……', win: '你的臉，我收下了。' } },
        T('tie', '回城告知鐵寒山', '鐵寒山長長吐出一口氣：「結案。」\n\n他解下腰間的酒葫蘆遞給你：「知州大人在大街那頭等你。去吧，別讓他久等。」', '飲一口酒')], rw: { st: 320, exp: 14, items: { yh_drill: 1 } } },
    { id: 'm7', main: 1, pre: 'm6', name: '青州無恙', giver: 'song', offer: '宋知白整衣，鄭重一揖：「宋某代七戶人家，謝過道友。」\n\n「只是那千面郎不過一介戲子，邪功從何而來？審問時他只說了四個字——『雲上有人』。此事牽涉仙門，宋某不敢聲張。請道友先替我把平安的消息告訴阿豆，他等很久了。」',
      steps: [T('dou', '告訴阿豆孩子們平安', '阿豆愣了一下，忽然嚎啕大哭，又用袖子抹了把臉：「我才沒哭！」\n\n他塞給你一顆磨得發亮的石子：「這個給你，我最好的一顆。以後你在青州，我罩你！」', '收下石子'),
        T('song', '回覆宋知白', '宋知白：「這塊客卿令請收下。從今日起，道友在青州城，便是自己人。」\n\n「『雲上有人』這四個字……道友回山之後，萬事小心。」', '收下客卿令')], rw: { st: 500, exp: 18, items: { yh_drill: 1, mt_spirit: 2 }, title: '青州客卿' } },

    { id: 's1', name: '玄鐵缺貨', giver: 'lu', offer: '魯大錘：「黑風礦洞的礦蛛把礦道全佔了，我這爐子三天沒吃過玄鐵！你去清一清，礦工才敢下去。」',
      steps: [K('qz_mine', 6, '清剿黑風礦洞的妖物'), T('lu', '回報魯大錘', '魯大錘咧嘴大笑：「聽見沒？礦車又響了！這塊器靈石是壓箱底的，歸你！」', '收下謝禮')], rw: { st: 160, exp: 7, items: { mt_spirit: 1, tr_20: 2 } } },
    { id: 's2', name: '一封家書', giver: 'lei', offer: '雷振：「有封信，要送到仙山腳下青溪坊市的臨水客棧，給柳三娘。鏢局的人手都在外頭，這趟你跑，鏢銀照給。」',
      steps: [T('mk_inn', '到青溪坊市，把信交給柳三娘', '柳三娘拆開信，看著看著就笑了：「這個死鬼，走鏢十年，總算知道寫信了。」\n\n「勞煩你帶句話回去：飯還熱著，叫他自己回來吃。」', '記下口信'), T('lei', '把口信帶給雷振', '雷振這條鐵打的漢子，臉紅到了脖子根：「她……她真這麼說？」\n\n「咳！鏢銀在這兒，拿去！這事不許說給柳半聞聽！」', '收下鏢銀')], rw: { st: 140, exp: 5 } },
    { id: 's3', name: '長卷缺三景', giver: 'mo', offer: '墨留白：「我要畫一幅青州長卷，從鏡湖一路畫到城門。還差三處景致，我腿腳慢，你替我去看看，回來說給我聽。」',
      steps: [L('替墨留白看三處景致', 'view1', 'view2', 'view3'), T('mo', '把所見說給墨留白聽', '墨留白閉目聽完，提筆疾書，墨色在絹上流淌成河。\n\n「好！橋頭這個白衣人便是你。千年之後，或許有人會問：此人是誰？」', '看看畫中的自己')], rw: { st: 120, exp: 6, items: { pill_41: 1 } } },
    { id: 's4', name: '三盞長明燈', giver: 'miao', offer: '清玄：「城中三盞長明燈，鎮著四方陰氣，前幾夜一齊滅了。貧道這把老骨頭走不動，勞煩道友替城隍爺跑個腿。」',
      steps: [L('點亮城中三盞長明燈', 'lamp1', 'lamp2', 'lamp3'), T('miao', '回城隍廟覆命', '清玄合十：「燈亮了，魂就認得路。方才殿裡的籤筒自己響了一聲——是支上籤。」', '接過平安符')], rw: { st: 100, exp: 5, items: { pill_12: 1 } } },
    { id: 's5', name: '河上不太平', giver: 'chen', offer: '老槳頭：「汴河渡口來了一夥水寇，見船就搶。我這把槳撐了五十年，沒怕過水，就怕這些人。」',
      steps: [K('qz_east_sea', 6, '到汴河渡口擊退水寇'), T('chen', '回報老槳頭', '老槳頭笑出一口缺牙：「好，好！往後你過汴河，不收船錢。」', '拱手作別')], rw: { st: 180, exp: 8, items: { pill_13: 1 } } },
    { id: 's6', name: '山中野味', giver: 'qin', offer: '秦娘子：「知州大人後日宴客，點名要百獸谷的山豬。獵戶進去三個，跑出來三個，豬一頭沒有。客官，幫個忙？」',
      steps: [K('qz_beast_valley', 6, '到百獸幽林谷狩獵'), T('qin', '把野味帶回望虹樓', '秦娘子眉開眼笑：「好肥的山豬！往後客官住店，熱水管夠。」', '嚐一口新菜')], rw: { st: 200, exp: 8, items: { pill_12: 2 } } },
    { id: 's7', name: '斷線的紙鳶', giver: 'dou', offer: '阿豆：「我的紙鳶斷線啦！往西邊飛，勾在北街盡頭的竹竿上了。大俠，你會輕功，幫我拿嘛！」',
      steps: [L('到北街西端取回紙鳶', 'kite'), T('dou', '把紙鳶還給阿豆', '阿豆抱著紙鳶又蹦又跳：「等我長大，也要飛到雲上面去！」', '摸摸他的頭')], rw: { st: 40, exp: 3 } }
  ];
  const QI = {}; for (const q of QUESTS) QI[q.id] = q;
  // 懸賞榜: three open at a time, a new one takes the place of a finished one
  const BOUNTY = [['qz_forest', 8], ['qz_mine', 8], ['qz_lake', 8], ['qz_danxia', 8], ['qz_grotto_bixia', 8], ['qz_beast_valley', 10], ['qz_bone_cave', 10], ['qz_east_sea', 10], ['qz_grotto_sword', 10], ['qz_blood_altar', 10]];
  const zoneLv = id => { const z = ((XX.world && XX.world.zones) || []).find(q => q.id === id); return (z && z.lv) || [12, 16]; };
  const nodeName = id => (W2.NODES[id] ? W2.NODES[id].name : id);
  for (const [r, n] of BOUNTY) {
    const lv = zoneLv(r);
    QI['b_' + r] = { id: 'b_' + r, bounty: 1, name: '懸賞・' + nodeName(r), giver: 'board', offer: '州府懸賞：' + nodeName(r) + '一帶妖物為患，凡討伐 ' + n + ' 隻者，憑榜領賞。',
      steps: [K(r, n, '到' + nodeName(r) + '討伐妖物'), { k: 'talk', npc: 'board', t: '回懸賞榜領賞', say: '榜旁文吏核過數目，蓋上大印：「無誤，賞銀在此。」', go: '領賞' }], rw: { st: 60 + lv[1] * 6, exp: 5, items: lv[1] >= 23 ? { pill_13: 1 } : { pill_12: 1 } } };
  }

  // ---- state ----
  function Z() {
    const f = W2.state.flags || (W2.state.flags = {});
    const z = f.qzc && typeof f.qzc === 'object' ? f.qzc : (f.qzc = {});
    z.done = z.done || {}; z.on = z.on || {}; z.say = z.say || {}; z.n = z.n | 0;
    if (!Array.isArray(z.b) || z.b.length !== 3) z.b = [0, 1, 2];
    return z;
  }
  const save = () => { W2.save(); mkDirty = true; };
  let mkDirty = true;
  const stepOf = id => { const a = Z().on[id], q = QI[id]; return a && q ? q.steps[a.s] || null : null; };
  const open = q => { const z = Z(); return !z.on[q.id] && !z.done[q.id] && (!q.pre || !!z.done[q.pre]); };
  const active = () => Object.keys(Z().on).filter(id => QI[id]);
  const available = () => QUESTS.filter(open);
  function accept(id) {
    const q = QI[id], z = Z(); if (!q || z.on[id] || (!q.bounty && !open(q))) return false;
    z.on[id] = { s: 0, k: 0, v: [] }; z.track = id; save(); toast('接下：' + q.name); return true;
  }
  function abandon(id) { const z = Z(); delete z.on[id]; if (z.track === id) z.track = active()[0] || null; save(); }
  function rwText(q) {
    const w = q.rw, o = []; if (w.st) o.push('靈石 ×' + w.st); if (w.exp) o.push('修為');
    for (const i in w.items || {}) o.push(iname(i) + ' ×' + w.items[i]); if (w.title) o.push('「' + w.title + '」身分'); return o.join('、');
  }
  function reward(q) {
    const w = q.rw; let g = 0;
    if (w.st) C.addStones(w.st);
    for (const i in w.items || {}) TL.give(i, w.items[i]);
    if (w.exp) { const r = RLM(), p = pP(), ex = Math.round((r && r.E ? r.E(p) : 10 * Math.pow(p, 1.5)) * w.exp); try { g = r ? r.gain(ex, 'quest') : C.gainExp(ex); } catch (e) { XX.logErr('qzc.exp', e); } }
    return rwText(q).replace('修為', '修為 +' + (g | 0));
  }
  // to the next step; at the end pays out and returns the reward text
  function advance(id) {
    const z = Z(), a = z.on[id], q = QI[id]; if (!a || !q) return null;
    a.s++; a.k = 0; a.v = [];
    if (a.s < q.steps.length) { save(); toast(q.name + '：' + q.steps[a.s].t); return null; }
    delete z.on[id];
    if (q.bounty) { z.n++; const i = z.b.findIndex(k => BOUNTY[k] && 'b_' + BOUNTY[k][0] === id); if (i >= 0) { let k = z.b[i]; do { k = (k + 1) % BOUNTY.length; } while (z.b.indexOf(k) >= 0); z.b[i] = k; } }
    else z.done[id] = 1;
    if (z.track === id) z.track = active()[0] || null;
    const t = reward(q); save(); toast('完成：' + q.name + '　' + t);
    if (q.main) banner(q.name, id === 'm7' ? '青州疑雲・全篇完' : '青州疑雲');
    return t;
  }

  // ---------------------------------------------------------------------------------------------
  // 3. positions
  // ---------------------------------------------------------------------------------------------
  const POS = {};
  function pos(id) {                            // npc / board / spot / market folk → { x, y, z, yaw }
    if (POS[id]) return POS[id];
    const d = NPC[id] || SPOT[id] || (id === 'board' ? BOARD : null);
    if (!d) { const m = QZ.people && QZ.people[id]; return m && m.spot ? m.spot : null; }
    let p;
    if (d.region) p = offRegion(d); else p = freeAt(d.at[0], d.at[1], 6, id === 'board' ? 5 : 0);
    if (!p) return null;
    if (d.to) p.yaw = Math.atan2(QM.O.x - d.to[0] - p.x, QM.O.z + d.to[1] - p.z);
    return (POS[id] = p);
  }
  function offRegion(d) { const r = QZ.region(d.region); return r ? freeAt(QM.O.x - (r.arrive.x + d.off[0]), r.arrive.z + d.off[1] - QM.O.z, 8) : null; }
  function targetOf(id) {                        // where the tracker points for quest id
    const st = stepOf(id), a = Z().on[id]; if (!st) return null;
    let p = null, h = 3.4;
    if (st.k === 'talk') p = pos(st.npc);
    else if (st.k === 'look') { let bd = 1e9; for (const s of st.spots) { if (a.v.indexOf(s) >= 0) continue; const q = pos(s); if (!q) continue; const e = hyp(q.x - P.x, q.z - P.z); if (e < bd) { bd = e; p = q; } } h = 1.6; }
    else if (st.k === 'duel') p = offRegion(st);
    else if (st.k === 'kill') { const r = QZ.region(st.region); if (r && hyp(P.x - r.x, P.z - r.z) > r.rb) p = { x: r.arrive.x, z: r.arrive.z, y: hAt(r.arrive.x, r.arrive.z) }; }
    return p ? { id: 'qzc_' + id, x: p.x, z: p.z, y: p.y, h } : null;
  }
  function lineOf(id) {
    const st = stepOf(id), a = Z().on[id]; if (!st) return '';
    return st.t + (st.k === 'kill' ? '（' + Math.min(a.k, st.n) + '/' + st.n + '）' : st.k === 'look' && st.spots.length > 1 ? '（' + a.v.length + '/' + st.spots.length + '）' : '');
  }

  // ---------------------------------------------------------------------------------------------
  // 4. dialogue
  // ---------------------------------------------------------------------------------------------
  const leave = () => ({ label: '離開', leave: true, act: () => null });
  const who = id => NPC[id] || (id === 'board' ? { name: BOARD.name, title: '州府張貼' } : QZ.people[id]);
  const dlg = (id, text, choices, why) => { const n = who(id); return { id: 'qzc_' + id, seal: id === 'board' ? '榜' : n.name[0], name: n.name, title: n.title || '', text, choices, why }; };
  function lvText(q) {
    const s = q.steps.find(k => k.k === 'kill'); if (!s) return '';
    const lv = zoneLv(s.region), r = RLM(); let t = lv[0] + '–' + lv[1]; try { if (r && r.zoneText) t = r.zoneText(lv[0], lv[1]); } catch (e) { /* realm */ }
    return '　' + nodeName(s.region) + '：' + t;
  }
  const offerDlg = (id, q) => dlg(id, q.offer, [
    { label: '接下「' + q.name + '」', pri: true, act: () => { accept(q.id); return null; } },
    { label: '容我想想', leave: true, act: () => null }], '酬謝：' + rwText(q) + lvText(q));
  const stepDlg = (id, qid) => { const st = stepOf(qid); return dlg(id, st.say, [
    { label: st.go || '繼續', pri: true, act: () => {
      const r = advance(qid);
      const nx = QUESTS.find(q => q.giver === id && open(q) && q.main);       // the chain goes on with the same person
      return r && nx ? offerDlg(id, nx) : null;
    } }, { label: '先談別的', act: () => menu(id) }], QI[qid].name); };
  function menu(id) {
    const n = NPC[id], z = Z(), ch = [];
    for (const q of QUESTS) if (q.giver === id && open(q)) ch.push({ label: '！' + q.name, pri: true, act: () => offerDlg(id, q) });
    for (const qid of active()) if (QI[qid].giver === id || (stepOf(qid) || {}).npc === id) {
      const st = stepOf(qid);
      if (st.k === 'talk' && st.npc === id) ch.push({ label: '？' + QI[qid].name, pri: true, act: () => stepDlg(id, qid) });
      else ch.push({ label: '…' + QI[qid].name + (z.track === qid ? '（追蹤中）' : '（追蹤）'), act: () => { z.track = qid; save(); toast(lineOf(qid)); return null; } });
    }
    SVC[n.svc] && SVC[n.svc](id, ch);
    ch.push(leave());
    const L0 = n.after && z.done.m7 ? [n.after].concat(n.idle) : n.idle, k = (z.say[id] | 0) % L0.length; z.say[id] = k + 1;
    return dlg(id, L0[k], ch, n.svc === 'clinic' ? '持有靈石：' + stones() : undefined);
  }
  const SVC = {
    inn: (id, ch) => ch.push({ label: '住店一晚（20 靈石）', act: () => { if (pay(20)) { PL.hp = PL.hpMax; PL.mp = PL.mpMax; toast('一夜好眠，氣血內力回滿。'); } return null; } }),
    clinic: (id, ch) => { for (const [it, p] of [['pill_11', 30], ['pill_12', 70], ['pill_13', 70], ['pill_14', 260]]) ch.push({ label: iname(it) + '（' + p + ' 靈石）', disabled: stones() < p, reason: '靈石不足', act: () => { if (pay(p)) { TL.give(it, 1); toast('購得 ' + iname(it)); } return menu(id); } }); },
    smith: (id, ch) => ch.push({ label: '借爐煉器', act: () => { try { XX.craft && XX.craft.open && XX.craft.open('forging'); } catch (e) { XX.logErr('qzc.smith', e); } return null; } }),
    temple: (id, ch) => ch.push({ label: '上香（回復三成氣血）', act: () => { PL.hp = Math.min(PL.hpMax, PL.hp + PL.hpMax * .3); toast('心神一定。'); return null; } }),
    boat: (id, ch) => ch.push({ label: '搭船（開啟青州大地圖）', act: () => { W2.openMap('qz_city'); return null; } })
  };
  function boardDlg() {
    const z = Z(), rdy = active().filter(q => { const s = stepOf(q); return s && s.k === 'talk' && s.npc === 'board'; }), ch = [];
    for (const q of rdy) ch.push({ label: '領賞・' + QI[q].name, pri: true, act: () => stepDlgB(q) });
    for (const k of z.b) { const q = BOUNTY[k] && QI['b_' + BOUNTY[k][0]]; if (q && !z.on[q.id]) ch.push({ label: '揭榜・' + nodeName(BOUNTY[k][0]), act: () => offerDlg('board', q) }); }
    if (active().length) ch.push({ label: '我的差事（' + active().length + '）', act: listDlg });
    ch.push(leave());
    const nx = QUESTS.find(q => q.main && open(q)), av = available().filter(q => !q.main);
    return dlg('board', '榜上貼著幾張州府告示，墨跡未乾。' + (nx ? '\n\n城中傳言：' + who(nx.giver).title + who(nx.giver).name + '正在找人幫忙。' : '') + (av.length ? '\n有事相求：' + av.map(q => who(q.giver).name).join('、') : ''), ch, '已領懸賞 ' + z.n + ' 次');
  }
  const stepDlgB = qid => dlg('board', stepOf(qid).say, [{ label: '領賞', pri: true, act: () => { advance(qid); return boardDlg(); } }]);
  function listDlg() {
    const z = Z(), ids = active();
    if (!ids.length) return boardDlg();
    return dlg('board', ids.map(q => (z.track === q ? '◆ ' : '・') + QI[q].name + '\n　' + lineOf(q)).join('\n'),
      ids.map(q => ({ label: QI[q].name, act: () => oneDlg(q) })).concat([{ label: '停止追蹤（顯示主線）', act: () => { z.track = null; save(); return listDlg(); } }, { label: '返回', act: boardDlg }]));
  }
  const oneDlg = q => dlg('board', QI[q].name + '\n\n' + lineOf(q), [{ label: '追蹤', pri: true, act: () => { Z().track = q; save(); return listDlg(); } }, { label: '放棄（進度清空）', act: () => { abandon(q); return listDlg(); } }, { label: '返回', act: listDlg }], '酬謝：' + rwText(QI[q]));
  function talkDlg(id) {
    if (id === 'board') return boardDlg();
    const q = active().find(k => { const s = stepOf(k); return s && s.k === 'talk' && s.npc === id; });
    if (q) return stepDlg(id, q);
    return menu(id);
  }
  function talkTo(id) { const f = FIG[id]; if (f) f.yaw = Math.atan2(P.x - f.x, P.z - f.z); return talk(talkDlg(id)); }

  // ---------------------------------------------------------------------------------------------
  // 5. look / kill / duel
  // ---------------------------------------------------------------------------------------------
  const lookFor = sid => active().find(q => { const s = stepOf(q); return s && s.k === 'look' && s.spots.indexOf(sid) >= 0 && Z().on[q].v.indexOf(sid) < 0; });
  function look(sid) {
    const q = lookFor(sid); if (!q) return false;
    const a = Z().on[q], st = stepOf(q); a.v.push(sid);
    const n = SPOT[sid]; talk({ id: 'qzc_look', seal: '察', name: n.name, title: QI[q].name, text: n.text, choices: [{ label: '記下', leave: true, act: () => null }] });
    if (a.v.length >= st.spots.length) advance(q); else save();
    return true;
  }
  XX.on('enemyKilled', e => {
    try {
      if (!e || e.dummy || e.rd) return; let ch = false, r = null;
      for (const q of active()) {
        const st = stepOf(q); if (!st || st.k !== 'kill') continue;
        r = r || QZ.at(e.x, e.z, 8); if (!r || r.id !== st.region) continue;
        const a = Z().on[q]; a.k++; ch = true;
        if (a.k >= st.n) advance(q);
      }
      if (ch) save();
    } catch (er) { XX.logErr('qzc.kill', er); }
  });
  let DU = null;
  const duelQ = () => active().find(q => { const s = stepOf(q); return s && s.k === 'duel'; });
  function startDuel() {
    const q = duelQ(); if (!q || DU) return false;
    const st = stepOf(q), s = offRegion(st), f = st.foe; if (!s) return false;
    showFoe(false);
    const def = Object.assign({}, f, { p: clamp(pP(), 14, 26) + 1, named: true, hpK: 3.4, atkK: 1.05, offA: 0, dist: 7 });
    const rs = RL && RL.startCustomDuel ? RL.startCustomDuel([def], { arena: { x: s.x, y: s.y, z: s.z, r: 22 }, tokens: 2, banner: [f.name, f.title],
      onWin: () => { DU = null; if (stepOf(q) === st) advance(q); }, onLose: () => { DU = null; toast('敗於' + f.name + '之手，調息後再來。'); } }) : null;
    if (!rs) { toast('此刻無法對決。'); return false; }
    DU = rs; return true;
  }

  // ---------------------------------------------------------------------------------------------
  // 6. figures, interactables, overhead names
  // ---------------------------------------------------------------------------------------------
  const FIG = {}, INT = {};
  const mkFig = (n, s) => { const f = ES.figure({ T: { model: 'human', hover: 0, far: 120 }, x: s.x, y: s.y, z: s.z, yaw: s.yaw || 0, r: .42, h: 1.75, look: n.look, glow: 0, pose: n.look.indexOf('spear') >= 0 || n.look.indexOf('sabre') >= 0 ? 'guard' : 'idle', sc: n.sc || 1 }); Object.assign(f, { name: n.name, title: n.title, qzc: 1 }); ES.figures.push(f); return f; };
  const rmFig = k => { const f = FIG[k]; if (!f) return; f.dead = true; f.hide = true; const i = ES.figures.indexOf(f); if (i >= 0) ES.figures.splice(i, 1); delete FIG[k]; };
  function showFoe(on) {
    const q = on ? duelQ() : null, st = q && stepOf(q), s = st && offRegion(st);
    if (s && !DU && hyp(s.x - P.x, s.z - P.z) < 110) { if (!FIG.foe) { FIG.foe = mkFig(st.foe, s); } } else rmFig('foe');
  }
  function initInter() {
    const F = XX.playerFx; if (!F || !F.addInteractable || INT.board) return;
    const add = (k, p, o) => { INT[k] = Object.assign({ id: 'qzc_' + k, x: p.x, y: null, z: p.z, r: 2.8, prio: .8 }, o); F.addInteractable(INT[k]); };
    for (const id in NPC) add(id, pos(id), { label: () => '交談・' + NPC[id].name, onInteract: () => talkTo(id) });
    add('board', pos('board'), { r: 3, label: () => '查看・' + BOARD.name, onInteract: () => talkTo('board') });
    for (const id in SPOT) { const p = pos(id); if (p) add('at_' + id, p, { r: 3.4, prio: 1.2, off: true, label: () => '查看・' + SPOT[id].name, onInteract: () => look(id) }); }
    const dq = QUESTS.find(q => q.steps.some(s => s.k === 'duel')), ds = dq.steps.find(s => s.k === 'duel'), dp = offRegion(ds);
    if (dp) add('foe', dp, { r: 3.6, prio: 1.2, off: true, label: () => '攔下・' + ds.foe.name, onInteract: startDuel });
    // people of the 青溪坊市 who take part in a city quest
    for (const q of QUESTS) for (const s of q.steps) { const m = s.k === 'talk' && !NPC[s.npc] && QZ.people[s.npc]; if (!m || m.qzc) continue; const d0 = m.dlg; m.qzc = 1; m.dlg = () => { const k = active().find(i => { const t = stepOf(i); return t && t.k === 'talk' && t.npc === s.npc; }); return k ? Object.assign(stepDlg(s.npc, k), { choices: [stepDlg(s.npc, k).choices[0], { label: '先談別的', act: d0 }] }) : d0(); }; }
  }
  // ！ can take　？ can hand in
  function markOf(id) {
    for (const q of active()) { const s = stepOf(q); if (s && s.k === 'talk' && s.npc === id) return '？'; }
    if (id !== 'board') for (const q of QUESTS) if (q.giver === id && open(q)) return '！';
    return '';
  }
  const st = document.createElement('style');
  st.textContent = '#qzcTags{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:1}#qzcTags div{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;color:#fff6e2;font:600 13px/1.25 "Noto Serif TC","Songti TC",serif;text-shadow:0 0 3px #000,0 1px 3px #000;will-change:transform}#qzcTags small{display:block;font-size:10.5px;font-weight:500;color:#e2d3ac}#qzcTags b{display:block;font-size:24px;line-height:1;color:#ffd45e}#qzcTags .q b{color:#9fe6c4}';
  document.head.appendChild(st);
  const box = document.createElement('div'); box.id = 'qzcTags'; const TAG = {};
  function tags(show) {
    if (!box.parentNode) { const hud = document.getElementById('xh'); if (!hud) return; hud.insertBefore(box, hud.firstChild); }
    const M = typeof VP !== 'undefined' ? VP : null, r = show && M ? XX.canvasRect() : null;
    for (const id of TAGIDS) {
      const p = r && POS[id]; let t = TAG[id], vis = false;
      if (p) {
        const d = hyp(p.x - P.x, p.z - P.z), mk = MARK[id], far = mk ? 70 : 24;
        if (d < far && Math.abs(P.y - p.y) < 30) {
          const x = p.x, z = p.z, y = p.y + (id === 'board' ? 3.1 : 2.05 * ((NPC[id] || {}).sc || 1)), w = M[3] * x + M[7] * y + M[11] * z + M[15];
          if (w > .3) {
            const nx = (M[0] * x + M[4] * y + M[8] * z + M[12]) / w, ny = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w;
            if (Math.abs(nx) < 1 && Math.abs(ny) < 1) {
              vis = true; if (!t) { t = TAG[id] = { el: document.createElement('div'), key: '' }; box.appendChild(t.el); }
              const nm = d < 24, key = mk + nm; if (t.key !== key) { t.key = key; t.el.className = mk === '？' ? 'q' : ''; t.el.innerHTML = (mk ? '<b>' + mk + '</b>' : '') + (nm ? who(id).name + '<small>' + (who(id).title || '') + '</small>' : ''); }
              t.el.style.transform = 'translate(' + (r.left + (nx * .5 + .5) * r.width).toFixed(1) + 'px,' + (r.top + (.5 - ny * .5) * r.height).toFixed(1) + 'px) translate(-50%,-100%)';
              t.el.style.opacity = clamp((far - d) / (far * .25), 0, 1).toFixed(2);
            }
          }
        }
      }
      if (t && t.vis !== vis) { t.vis = vis; t.el.style.display = vis ? '' : 'none'; }
    }
  }
  const TAGIDS = Object.keys(NPC).concat('board'), MARK = {};
  let tT = 0, here = false;
  XX.reg('tick', function qzCityTick(dt) {
    if (XX.state !== 'play') { if (here) tags(false); here = false; return; }
    if ((tT -= dt) <= 0 || mkDirty) {
      tT = .4; mkDirty = false;
      try {
        initInter(); here = QM.inPlain(P.x, P.z) && P.y < QM.cloudY;
        for (const id in NPC) { const p = pos(id), near = here && hyp(p.x - P.x, p.z - P.z) < 120; if (near && !FIG[id]) FIG[id] = mkFig(NPC[id], p); else if (!near && FIG[id]) rmFig(id); }
        for (const id of TAGIDS) MARK[id] = markOf(id);
        for (const id in SPOT) if (INT['at_' + id]) INT['at_' + id].off = !lookFor(id);
        showFoe(here); if (INT.foe) INT.foe.off = !duelQ() || !!DU;
      } catch (e) { XX.logErr('qzc.tick', e); }
    }
    if (here) tags(true); else if (box.parentNode) tags(false);
  }, 'qzCityTick');

  // the notice board
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('qzCityBoard', function (K) {
    const p = pos('board'); if (!p) return;
    K.beginChunk('qzc:board', { far: 260 });
    K.sub(p.x, p.y, p.z, p.yaw, () => {
      K.style([.36, .20, .13], K.M.WOOD, .04);
      for (const s of [-1, 1]) K.box(s * 1.45, -.3, 0, .2, 3.1, .2);
      K.box(0, .85, 0, 2.8, 1.45, .1); K.box(0, 2.42, 0, 3.3, .14, .3);
      K.style([.18, .22, .23], K.M.TILE, .03); K.box(0, 2.74, 0, 3.9, .14, 1.1);
      K.style([.90, .85, .70], K.M.PLAIN, .03);
      for (const [x, y, w, h] of [[-.95, 1.1, .6, .9], [-.2, 1.25, .55, .75], [.45, 1.05, .5, .95], [1.02, 1.3, .45, .7]]) K.box(x, y, .07, w, h, .02);
      K.style([.70, .16, .12], K.M.PLAIN, .02); for (const x of [-.8, -.05, .58, 1.12]) K.box(x, 1.32, .085, .13, .13, .02);
    });
    K.colBox(p.x, p.z, 1.6, .25, p.yaw, p.y - 1, p.y + 3);
    K.endChunk();
  });
  // the things to look at: well, stone lamps, kite, altar
  XX.arch && XX.arch.addBuilder && XX.arch.addBuilder('qzCityProps', function (K) {
    const M = K.M, stone = [.50, .50, .46];
    const each = (id, d, dz, fn) => {
      const p = pos(id); if (!p) return; let x = p.x + d, z = p.z;
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, u = p.x + Math.cos(a) * d, v = p.z + Math.sin(a) * d; if (!QM.blocked(u, v, hAt(u, v), .9) && !QM.treeNear(u, v, 1.6)) { x = u; z = v; break; } }
      K.beginChunk('qzc:' + id, { far: 160 }); K.sub(x, hAt(x, z), z, 0, fn); K.endChunk(); };
    each('northwell', 1.2, 0, () => {
      K.style(stone, M.STONE, .05, 3); for (const s of [-1, 1]) { K.box(s * .62, -.2, 0, .24, .95, 1.48); K.box(0, -.2, s * .62, 1.0, .95, .24); }
      K.style([.03, .04, .05], M.PLAIN, 0); K.box(0, .3, 0, 1.0, .06, 1.0);
      K.style([.34, .22, .14], M.WOOD, .04); for (const s of [-1, 1]) K.box(s * .7, 0, 0, .13, 2.1, .13); K.box(0, 2.0, 0, 1.7, .13, .13); K.box(0, 1.1, 0, .04, .9, .04);
    });
    for (const id of ['lamp1', 'lamp2', 'lamp3']) each(id, 1, 0, () => {
      K.style(stone, M.STONE, .05, 3); K.box(0, -.2, 0, .8, .42, .8); K.box(0, .2, 0, .28, 1.0, .28); K.box(0, 1.2, 0, .66, .12, .66);
      K.style([1, .78, .42], M.GLOW, .02); K.box(0, 1.32, 0, .4, .4, .4);
      K.style(stone, M.STONE, .05, 3); K.box(0, 1.72, 0, .9, .14, .9); K.box(0, 1.86, 0, .4, .2, .4);
    });
    each('altar', 1.4, 0, () => {
      K.style([.30, .29, .31], M.STONE, .06, 3); K.box(0, -.8, 0, 2.6, 1.1, 1.7); K.box(0, .3, 0, 2.0, .5, 1.1);
      K.style([.86, .83, .74], M.PLAIN, .05); for (let k = 0; k < 9; k++) K.box(-1.1 + k * .275, .3, .68 + (k % 2) * .06, .2, .2, .2);
      K.box(0, .82, 0, .34, .44, .05);
      K.style([.55, .12, .10], M.GLOW, .02); for (const s of [-1, 1]) K.box(s * .8, .8, 0, .1, .26, .1);
    });
    each('kite', .9, 0, () => {
      K.style([.34, .22, .14], M.WOOD, .04); K.box(0, -.2, 0, .12, 3.0, .12);
      K.style([.30, .62, .66], M.PLAIN, .03); K.box(0, 2.5, .08, 1.5, .5, .03); K.box(0, 2.1, .08, .4, 1.2, .03);
      K.style([.85, .30, .22], M.PLAIN, .03); for (const s of [-1, 0, 1]) K.box(s * .16, 1.4, .08, .07, .7, .02);
    });
  });

  // ---------------------------------------------------------------------------------------------
  // 7. tracker + map markers (only while down in 青州)
  // ---------------------------------------------------------------------------------------------
  const QO = { stage: 0, title: '', text: '', target: null, progress: null, hidden: false, kind: 'job' };
  const tracked = () => { const t = Z().track; return here && t && stepOf(t) ? t : null; };
  const q0 = TL.quest, m0 = TL.markers;
  TL.quest = function () {
    try {
      const t = tracked();
      if (t) {
        const q = QI[t]; QO.stage = 'qzc_' + t; QO.title = (q.main ? '青州疑雲・' : q.bounty ? '' : '青州城・') + q.name; QO.target = targetOf(t);
        QO.text = lineOf(t) + active().filter(i => i !== t).slice(0, 3).map(i => '\n・' + QI[i].name + '　' + lineOf(i)).join('');
        return QO;
      }
    } catch (e) { XX.logErr('qzc.quest', e); }
    return q0.apply(this, arguments);
  };
  const MK = [];
  TL.markers = function () {
    const base = m0.apply(this, arguments);
    if (!here) return base;
    try {
      MK.length = 0; const t = tracked(), tg = t && targetOf(t);
      for (const m of base) if (!(t && m.kind === 'quest')) MK.push(m);
      if (tg) MK.unshift({ kind: 'quest', x: tg.x, z: tg.z, name: QI[t].name });
      for (const id of TAGIDS) if (MARK[id]) { const p = pos(id); if (!(tg && hyp(tg.x - p.x, tg.z - p.z) < 1) && hyp(p.x - P.x, p.z - P.z) < 260) MK.push({ kind: 'rumor', x: p.x, z: p.z, name: MARK[id] + who(id).name }); }
      return MK;
    } catch (e) { XX.logErr('qzc.markers', e); return base; }
  };

  XX.qzCity = {
    npcs: NPC, quests: QI, spots: SPOT, state: Z, pos, available: () => available().map(q => q.id), active, line: lineOf, target: targetOf, accept, abandon, advance, talkTo, dialog: talkDlg, look, startDuel,
    figures: () => Object.keys(FIG),
    debugWinDuel() { if (!DU) return false; for (const e of DU) C.damageEnemy(e, 1e9, {}); return true; }
  };
})();
