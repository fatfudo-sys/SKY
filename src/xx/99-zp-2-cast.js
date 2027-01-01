// 99-zp-2-cast.js — 名冊：雲夢宗弟子、煙雨鎮鎮民、青州百姓（互動方式見 99-zp-1-people.js 開頭）
//   p(名字, 身分, 外貌, 位置, [台詞…], { er 小差事, duel:[強度, 路數, [賭注…（超過 75 的當 75）], 開場, 認輸, 得勝], dan/forge 比試等級, shop, buy, swap, heal, buff, teach, game, pal, like 喜歡的東西 })
const XX = window.XX; if (!XX || !XX.people) return;
const p = XX.people.add, W_ = Math.PI;

// ═══════════════ 雲夢宗・山門與廣場 ═══════════════
const M = 'man,young,sect', F = 'woman,young,sect';
p('陸青禾', '守道弟子', M + ',spear', 'crowd:disciple0', ['「站了三年，我認得每一塊石板。第十七塊會響，別踩。」', '「新來的都問我累不累。累。可是日出的時候，這裡最好看。」', '「說話可以，別擋著路。師兄會看。」'], { zone: '神道', er: ['letter', 'kill', 'find'], duel: [.95, 'jw', [30], '守道的槍，專防闖山的。來！', '好！這一招我記下了。', '山門可不是這麼闖的。'], like: ['ration', 'qingcha'] });
p('秦無咎', '守道弟子', F + ',sword', 'crowd:disciple1', ['「名字是師父起的。他說，人哪能無咎，但總得有人這麼叫你。」', '「劍我每天擦兩遍。一遍給劍，一遍給自己。」'], { zone: '神道', duel: [1.05, 'sw', [30, 100], '我的劍，不快，但不錯。', '……是我錯了一招。', '你急了。急，就有咎。'], pal: 1, like: ['it_43', 'mint'] });
p('葉小舟', '守道弟子', M + ',spear', 'crowd:disciple2', ['「啊？沒、沒看什麼。那邊……那邊是織衣坊。」', '「我家在江邊，從小撐船。到了山上，才知道雲也能撐。」'], { zone: '神道', er: ['letter', 'parcel'], duel: [.85, 'jw', null, '我、我會盡力的！', '哎呀，又輸了。'], like: ['crop_peach', 'spiritFish'] });
p('柳如眉', '守道弟子', F + ',sword', 'crowd:disciple3', ['「守道最要緊的是什麼？是記臉。你的臉，我記住了。」', '「昨晚後山有光。我報上去了，沒人信。」'], { zone: '神道', er: ['kill', 'find'], duel: [1, 'sw', [30], '看好了，只使一遍。', '你看懂了？……不簡單。'], pal: 1, like: ['honeysuckle'] });
p('韓石', '守道弟子', M + ',spear', 'crowd:disciple4', ['「嗯。」', '「……嗯。」他想了很久，又補了一句：「風大，多穿點。」', '「嗯？你還在啊。」'], { zone: '神道', duel: [1.15, 'mo', [50], '嗯。', '……嗯！', '嗯。（他伸手把你拉了起來）'], pal: 1, like: ['hareMeat', 'crop_yam'] });
p('顧南星', '守道弟子', F + ',sword', 'crowd:disciple5', ['「我在等一封信。等了兩個月。你說，山下的驛站是不是失火了？」', '「看見流星要許願。我許的都是：讓我換到夜班。」'], { zone: '神道', er: ['letter', 'letter', 'parcel'], game: 'riddle', like: ['q_ember_leaf', 'crop_peach'] });
p('溫硯', '擂台記錄弟子', M + ',sword', 'crowd:disciple6', ['「你的勝負我都記著。第一次上台，腿抖了十一下。」', '「記錄這種事，要緊的不是誰贏，是怎麼贏的。」'], { zone: '比武台', er: ['mat', 'find'], duel: [1.1, 'sw', [50, 150], '我記過三千場比試。你的招，我大約都見過。', '第三千零一場。這一招，沒見過。', '與第四百二十場，一模一樣的破綻。'], like: ['oldCoin'] });
p('裴行遠', '擂台監場弟子', F + ',sword', 'crowd:disciple7', ['「上台前先把遺……我是說，先把鞋帶繫好。」', '「點到為止。誰不止，我就點誰。」'], { zone: '比武台', duel: [1.2, 'sw', [50, 150], '監場的人，也會手癢。', '好，這場我判你贏。', '出界。……人還沒出，心先出了。'], teach: ['「你出招前肩膀會先動。改掉它，至少多贏三成。」', '「別看劍，看腳。人會用手騙你，不會用腳騙你。」'], like: ['it_43'] });
p('洪鎮山', '山門護法', 'man,sect,spear,big', 'crowd:guardL', ['「過了這道門，山下的事，就先放下。放不下的，也帶進來吧，裡頭寬敞。」', '「左邊是我，右邊是我弟。別叫錯。」'], { zone: '山門', duel: [1.35, 'mo', [100], '護法之槍，三十斤。接得住？', '接住了！痛快！'], er: ['kill'], like: ['tigerBone', 'crop_rice'] });
p('洪鎮海', '山門護法', 'man,sect,spear,big', 'crowd:guardR', ['「右邊是我，左邊是我哥。他先生出來一炷香，唸了一輩子。」', '「山門十年沒破過。破那次……是我娘來看我們。」'], { zone: '山門', duel: [1.35, 'jw', [100], '我哥跟你打過了？那我更不能輸。', '可別告訴我哥。', '哈！這下我贏他一場！'], er: ['kill', 'letter'], like: ['boarHide', 'crop_rice'] });
// 新入門的候補弟子
p('杜小七', '記名弟子', 'blue,topknot', 'crowd:cand0', ['「我測了三次靈根。第三次石碑亮了一下，可能是太陽。」', '「我娘說，做不成仙人，就回家賣豆腐。我覺得也不錯。」'], { zone: '測靈碑', er: ['mat', 'letter'], duel: [.75, 'jw', null, '請、請多指教！', '我就知道……不過我多撐了三招！'], game: 'rps', like: ['ration'] });
p('石敢言', '記名弟子', 'brown,headband', 'crowd:cand1', ['「我有話直說：你們宗門的飯，鹹了。」', '「說實話會得罪人。不說實話，我會得罪我自己。」'], { zone: '測靈碑', er: ['kill', 'mat'], duel: [.85, 'mo', [20], '我先說，我會贏。', '我收回剛才那句。'], pal: 1, like: ['hareMeat'] });
p('沈半夏', '記名弟子', 'woman,teal', 'crowd:cand2', ['「我爹是藥商，我聞一下就知道你昨天吃了什麼藥。」', '「半夏有毒，要用薑制。我爹說，我也是。」'], { zone: '測靈碑', dan: 3, danSay: '「我沒煉過幾爐，不過我鼻子好。」', buy: [['herb', 4, 12], ['honeysuckle', 5, 10], ['toadVenom', 14, 5]], like: ['mint', 'tr_01'] });
p('容若川', '記名弟子', 'white,teal,topknot,sword', 'crowd:cand3', ['「在下家傳劍法七十二路，已失傳七十一路。」', '「剩下的那一路，是收劍。」'], { zone: '比武台', duel: [1, 'sw', [30, 80], '請看家傳劍法，第七十二路！', '看來，得把另外七十一路找回來。'], er: ['find'], like: ['oldCoin', 'antiqueCoin'] });
p('蒙薇', '記名弟子', 'woman,lilac,veil', 'crowd:cand4', ['「為什麼戴面紗？因為……早上沒洗臉。」', '「你猜我是誰家的？猜對了也不告訴你。」'], { zone: '比武台', game: 'riddle', duel: [1.1, 'mu', [50], '小心，我這招有點壞。', '哼，下次更壞。'], like: ['foxPelt', 'crop_peach'] });
p('趙鐵柱', '記名弟子', 'ochre,headband,sabre', 'crowd:cand5', ['「我爹說：打不過就喊。我嗓門大，從來沒輸過。」', '「好！打得好！哎，我還沒上台呢，先練練喝彩。」'], { zone: '比武台', duel: [.9, 'jw', [20], '哈——！！', '嗓子啞了，不打了。'], pal: 1, like: ['boarHide', 'ration'] });
p('蕭十里', '趕考的散修', 'grey,topknot,sabre', 'crowd:campA', ['「從北邊走來的，十里一歇，走了半年。」', '「千級天梯？比起我走過的路，不長。」'], { zone: '問道坪', duel: [1.05, 'jw', [30], '走江湖的刀，不好看。', '好看的反而厲害……我服。'], er: ['mat', 'letter'], like: ['ration', 'hareMeat'] });
p('木犀', '趕考的頭陀', 'indigo,headband,staff', 'crowd:campB', ['「坐著等，也是修行。蚊子來了，也是修行。」', '「要問天梯怎麼走？一級一級走。」'], { zone: '問道坪', teach: ['「氣沉丹田，不是憋氣。你臉都紅了。」', '「心裡有事的時候，先數呼吸。數到十，事還在，就再數十。」'], heal: 0, like: ['qingcha'] });
p('甄有財', '趕考的富家子', 'ochre,topknot', 'crowd:campC', ['「一百靈石，誰背我上去？……兩百？」', '「我爹捐了座橋，問能不能算一百級。長老說不能。」'], { zone: '問道坪', game: 'pot', buy: [['oldCoin', 9, 10], ['antiqueCoin', 110, 2], ['foxPelt', 18, 5]], like: ['antiqueCoin', 'crop_peach'] });

// ═══════════════ 庶務堂・膳堂・織衣坊 ═══════════════
p('許長風', '庶務弟子', 'man,young,sect,fangjin', [31.5, -5.5, -1.2], ['「領物要簽名，還物也要簽名，弄丟了……要寫檢討。」', '「周執事的算盤，半夜還在響。我有時候懷疑他是算盤成精。」'], { zone: '庶務堂', er: ['mat', 'parcel', 'find', 'kill'], shop: [['mt_sand', 14], ['it_27', 45], ['it_aura_talisman', 22], ['ration', 3]], buy: [['wood', 2, 20], ['oldIron', 6, 15], ['mt_sand', 9, 10]], like: ['qingcha'] });
p('賀三斤', '膳堂掌勺', 'man,portly,white,apron,cap', [37, 4, -1.6], ['「三斤是我出生的分量。現在？現在別問。」', '「仙人也要吃飯。辟穀的那幾個，半夜都來偷包子。」', '「味道鹹了？那是你汗流得不夠！」'], { zone: '膳堂', er: ['mat', 'mat', 'letter'], erMat: [['crop_veg', 2], ['hareMeat', 4], ['crop_rice', 2], ['spiritFish', 1]], buff: ['food', 10, '來一碗熱湯麵', '「趁熱！吃完再去拼命。」'], buy: [['hareMeat', 6, 12], ['crop_rice', 16, 6], ['crop_veg', 12, 6], ['spiritFish', 24, 4]], swap: [['hareMeat', 3, 'ration', 5, 3], ['crop_veg', 3, 'pill_12', 1, 2]], like: ['spiritFish', 'crop_yam'], thanks: '「好食材！晚上給你留個大碗！」' });
p('小饅頭', '膳堂幫工', 'boy,white,apron', [39.5, 7.5, -2.2], ['「我不叫小饅頭！我叫……算了，你叫我小饅頭吧。」', '「三斤叔說，等我能一個人揉完一缸麵，就教我炒菜。」'], { zone: '膳堂', sc: .78, er: ['find', 'mat', 'letter'], game: 'rps', like: ['crop_peach', 'oldCoin'] });
p('丁巧兒', '織衣坊繡娘', 'woman,young,pink,comb', [24, 9, -.6], ['「你的袖口開線了。站好，別動……好了。」', '「宗門的雲紋有九種。你身上這種，是『晴』。」', '「守道的那個小舟？他怎麼總往這邊看呀，這裡又沒有船。」'], { zone: '織衣坊', er: ['mat', 'letter', 'parcel'], erMat: [['spiderSilk', 4], ['foxPelt', 2], ['harePelt', 4]], swap: [['zlMarrow', 3, 'mt_sand', 3, 2], ['foxPelt', 3, 'tr_18', 1, 1]], swapSay: '「竹靈髓染出來的線，青得像剛下過雨。狐皮也缺。你有，我們就換。」', buy: [['spiderSilk', 11, 10], ['harePelt', 6, 10]], like: ['spiderSilk', 'foxPelt'] });
p('梅婆婆', '花圃管事', 'woman,old,teal,headscarf,basket', [-22, 8, 1], ['「花跟人一樣，澆太多會死，不澆也會死。難就難在剛剛好。」', '「我年輕的時候，也有人送過我一枝梅。後來他忙著看湖去了。」'], { zone: '花圃', shop: [['seed_herb', 4], ['seed_honeysuckle', 6], ['seed_tr01', 10], ['seed_tr02', 28], ['seed_peach', 24], ['fert_spirit', 26]], er: ['mat', 'letter'], swap: [['fert_spirit', 2, 'seed_tr06', 1, 1]], like: ['fert_spirit', 'qingcha'] });
p('莫聞', '傳信弟子', 'man,young,blue,douli,backpack', [8, -42, W_], ['「信使第一條規矩：不看。第二條：不問。第三條：不許笑。」', '「你知道一座宗門每天有多少封信嗎？四百封。其中三百封寫的是『今晚吃什麼』。」'], { zone: '山門內', er: ['letter', 'letter', 'parcel'], duel: [1, 'jw', [30], '送信的腿快，你跟得上？', '哎，信差點灑了！'], like: ['ration', 'mint'] });

// ═══════════════ 丹房 ═══════════════
p('柏青', '丹房弟子', 'man,young,sect,palegreen', [-15, -12, 1.4], ['「炸爐不丟人。丟人的是炸完沒關窗。」', '「我這眉毛？長得回來的。蘇師姐說的。」'], { zone: '丹房', dan: 4, bet: [30, 60], shop: [['herb', 5], ['honeysuckle', 6], ['mint', 5], ['tr_01', 14], ['pill_12', 40]], er: ['mat', 'brew'], conWin: '「咦？我贏了？我居然贏了！」', like: ['tr_01', 'it_27'] });
p('蘇木', '丹房藥童', 'boy,palegreen', [-17.5, -9.5, 2], ['「我會背三百味藥！第一味：甘草。第二味……你等等。」', '「搗藥要順著搗。逆著搗，藥會生氣。」'], { zone: '丹房', sc: .78, er: ['mat', 'find', 'letter'], erMat: [['herb', 8], ['mint', 5], ['honeysuckle', 5]], swap: [['herb', 10, 'pill_11', 3, 3], ['zlMarrow', 3, 'pill_13', 1, 2]], swapSay: '「師兄要竹靈髓做藥引，我又打不過竹靈……你有的話，我拿丹藥跟你換！」', like: ['crop_peach'] });
p('連翹', '丹房師姐', 'woman,sect,palegreen,earring', [-26, -13, .8], ['「要比就下注。沒有彩頭，爐火都不旺。」', '「別人說我煉丹像賭錢。不對。賭錢，我會輸。」'], { zone: '丹房', dan: 9, bet: [50, 75], ante: 'pill_14', danSay: '「先交錢，後開爐。輸了別哭，藥渣可以帶走。」', conYl: '「……拿去。下回我把爐子換了再來。」', buy: [['tr_01', 11, 8], ['foxPelt', 16, 6], ['toadVenom', 15, 6]], like: ['tr_05', 'crop_firefruit'] });
p('鍾離火', '丹房執火長老', 'oldman,darkbrown,beard,redsash', [-27, -24, .6], ['「老夫看火六十年。火也看了老夫六十年。」', '「年輕人只看丹，不看火。丹是火生的，懂嗎？」'], { zone: '丹房', dan: 15, bet: [50, 75], ante: 'pill_16', danSay: '「跟老夫比？好膽色。輸了，回去劈三天柴。」', conYl: '「好火候。……老夫六十年，沒白看。」', teach: ['「文火養神，武火定骨。你的火，總是差那麼一點耐心。」', '「看煙。白煙是水，青煙是藥，黃煙……是你該跑了。」'], like: ['tr_45', 'mj_corefire'] });

// ═══════════════ 煉器坊 ═══════════════
p('鐵無鋒', '煉器坊大匠', 'man,big,leatherapron,hammer', [43.9, -11.9, -1.5], ['「我這輩子打過最好的東西，是一口鍋。三斤還在用。」', '「劍有鋒，人就別太有鋒。都有鋒，要打架的。」'], { zone: '煉器坊', forge: 12, bet: [50, 75], ante: 'tr_19', conYl: '「好錘！這一錘，像我師父。」', shop: [['tr_18', 45], ['tr_19', 62], ['tr_24', 260], ['it_25', 20], ['mt_spirit', 95], ['qi_page', 75]], buy: [['oldIron', 7, 20], ['tr_18', 32, 5]], er: ['mat', 'smith'], erMat: [['tr_18', 1], ['oldIron', 5], ['mt_sand', 5]], like: ['tr_24', 'tr_22'] });
p('司徒炭', '燒炭弟子', 'man,black,apron', [42.5, -15.5, -1.2], ['「你看我黑，其實我白。洗一次要半天，不划算。」', '「松炭火急，竹炭火穩，桃木炭……燒起來有點甜。」'], { zone: '煉器坊', buy: [['wood', 3, 30], ['bamboo', 4, 30]], swap: [['treeHeart', 2, 'oldIron', 4, 3], ['zlMarrow', 3, 'mt_sand', 3, 2]], swapSay: '「柴和竹子我付錢買。要換東西，得拿燒得出好炭的來：古木心，或者竹靈髓。」', er: ['mat', 'smith'], erMat: [['wood', 10], ['bamboo', 8]], duel: [1.05, 'mo', [40], '別弄髒你衣服啊。', '還是髒了。對不住。'], like: ['tr_21'] });
p('盧雁', '鑄劍師姐', 'woman,sect,leatherapron,sword', [40.8, -19.1, -.8], ['「劍打好的那一刻會叫一聲。很小聲。你得比它更安靜，才聽得見。」', '「斷掉的劍我都留著。它們替人擋過東西。」'], { zone: '煉器坊', forge: 7, bet: [40, 75], ante: 'mt_spirit', duel: [1.2, 'sw', [80, 200], '我打的劍，我最知道怎麼用。', '好劍，好手。'], er: ['smith', 'find', 'mat'], erMat: [['mt_sand', 6], ['oldIron', 6]], like: ['it_43', 'tr_19'] });

// ═══════════════ 藏經塔・碧玉湖 ═══════════════
p('聞人書', '抄經弟子', 'man,young,sect,fangjin', [-64, 76.1, -2.2], ['「我抄了四年書，抄錯過一個字。那個字，害人多練了三年。」', '「代寫書信，三文一封。情書……情書要加錢。」'], { zone: '藏經塔', game: 'riddle', er: ['find', 'letter', 'parcel'], teach: ['「書上說『氣走中庭』，抄本多寫作『氣走中亭』。難怪你練得像逛花園。」'], swap: [['q_ember_leaf', 1, 'it_44', 1, 2]], like: ['oldCoin', 'qingcha'] });
p('方老', '掃塔的老人', 'oldman,grey,patched', [-58.6, 82.1, -1.8], ['「掃地要從裡往外掃。人心也是。」', '「老了，記性不好。你叫什麼來著？……哦。好名字。」', '「葉子掉了還會長。所以不用急著掃完。」'], { zone: '藏經塔', teach: ['老人用掃帚在地上劃了一道。只是一道，你卻看了很久。「看見什麼了？看見了就好。」', '「你的劍太用力了。劍又沒惹你。」'], er: ['find', 'mat'], erMat: [['bamboo', 5]], like: ['qingcha', 'it_44'] });
p('白露', '湖畔琴師', 'woman,young,white,pearls', [-80, 20, -1.6], ['「坐一會兒吧。湖不會走，我也不會。」', '「這支曲子沒有名字。聽的人不一樣，它就不一樣。」'], { zone: '碧玉湖', heal: 12, healSay: '一曲終了，你才發現肩上的傷不疼了。', buff: ['tea', 0, '聽一支曲子', '琴聲像水一樣漫過來。'], er: ['letter', 'find', 'mat'], erMat: [['honeysuckle', 4], ['crop_peach', 1]], like: ['crop_peach', 'it_44'] });
p('蕭逐浪', '湖上舟子', 'man,young,sect,headband', [-81.5, 8, -1.4], ['「湖底有一座沉了的亭子。月亮大的時候，看得見它的影子。」', '「我划船從不靠岸。……好吧，吃飯的時候靠。」'], { zone: '碧玉湖', game: 'pot', er: ['find', 'kill'], pal: 1, duel: [1.15, 'jw', [60], '岸上打不公平。算了，讓你。', '下回在船上打！'], like: ['spiritFish', 'hareMeat'] });

// ═══════════════ 劍場・比武台・洗靈池 ═══════════════
p('冷千秋', '劍峰弟子', 'man,young,sect,sword,black', [109, 27, 1.2], ['「你擋住我的影子了。我在跟它練劍。」', '「劍峰的人不愛說話。愛說話的，都被派去接引了。」'], { zone: '劍場', duel: [1.35, 'sw', [150, 400], '一招見血，三招見分曉。', '三招……我用了三十招。', '你還沒準備好。'], pal: 1, like: ['tr_19', 'it_43'] });
p('燕歸', '劍峰師妹', 'woman,young,sect,sword', [111.5, 22.9, .6], ['「我第一名！剛才跑步，你沒看到嗎？」', '「千秋師兄說我劍太快，心太慢。心慢不好嗎？可以多看幾眼風景。」'], { zone: '劍場', duel: [1.15, 'sw', [60, 150], '看誰快！', '啊，被你追上了！'], pal: 1, er: ['kill', 'find', 'letter'], like: ['crop_firefruit', 'mint'] });
p('阮星河', '劍峰大師兄', 'man,sect,sword,silver', [120, 40, -2.4], ['「師弟師妹們都說我嚴。他們不知道，師父在的時候，我每天挨兩頓。」', '「萬劍碑上有一道是我刻的。最淺的那道。那年我七歲。」'], { zone: '萬劍碑', duel: [1.6, 'sw', [300, 800, 'mt_soul'], '大師兄陪你練練。出全力，不然就是看不起我。', '……好。劍峰以後，要看你的了。', '基本功。回去再揮一千下。'], teach: ['「握劍像握鳥。緊了會死，鬆了會飛。」', '「不要想著贏。想著這一劍，該落在哪裡。」'], like: ['tr_55', 'q_sword_seal_frag'] });
p('雷鳴', '煉體弟子', 'man,big,sect,headband,fists', [9.5, -33, .4], ['「你打我一拳試試？……再用力點？……你打了嗎？」', '「他們練劍，我練自己。自己不會斷。」', '「小棠師妹……咳，沒事。今天天氣真硬。」'], { zone: '比武台', duel: [1.3, 'mo', [80, 200], '來！別打臉就行！', '哈哈，骨頭都響了，舒坦！'], pal: 1, like: ['tigerBone', 'boarHide'] });
p('唐小棠', '暗器師妹', 'woman,young,sect,ochre,daggers2', [27.5, -34, -1], ['「別靠太近，我袖子裡有……很多東西。」', '「昨天有人送了我一塊石頭。說是『像你一樣硬』。這是誇人嗎？」'], { zone: '比武台', duel: [1.25, 'mu', [80, 200], '數到三。一——', '你犯規！你居然躲開了！', '三。'], er: ['mat', 'find'], erMat: [['toadVenom', 3], ['spiderSilk', 3]], like: ['toadVenom', 'spiderSilk'] });
p('金不換', '擂台莊家', 'man,portly,sect,gold', [12.1, -19.2, 2.6], ['「買定離手！……噓，周執事走過去了嗎？」', '「我不賭博。我只是相信你會輸，並且願意為此付錢。」'], { zone: '比武台', game: 'pot', duel: [1.1, 'jw', [100, 300, 1000], '我自己下場？也行，賠率一賠一。', '虧了虧了！', '承惠，承惠。'], buy: [['antiqueCoin', 130, 2], ['oldCoin', 10, 10]], like: ['antiqueCoin'] });
p('傅雲深', '內門首席', 'man,sect,sword,gold', [21, -21, -2.2], ['「首席這個位子，坐上去才知道風大。」', '「所有人都等著看我輸。包括我自己，有時候。」'], { zone: '比武台', duel: [1.65, 'sw', [500, 1500, 'yh_drill'], '首席應戰。', '好。首席這兩個字，先寄在你那裡。', '你離這裡，還有七步。'], like: ['tr_55', 'mt_soul'] });
p('陶然', '醉劍師兄', 'man,patched,sword,beard', [-3, -33, .4], ['「酒？什麼酒？這是……丹液。丹液！」', '「醒的時候我只會三招。醉了，我也不知道我會幾招。」'], { zone: '廣場', duel: [1.3, 'jw', [100, 250], '嗝——請。', '醒了。被你打醒了。', '咦，你怎麼有三個？'], swap: [['crop_rice', 2, 'pill_b1', 1, 1], ['hareMeat', 2, 'pill_13', 2, 1]], swapSay: '「兔肉好，下酒。……下丹液。你拿來，我分你兩份散劑，醒酒用的。」', buff: ['whet', 15, '討一口酒', '一口下去，連劍都燙手。'], like: ['crop_rice', 'crop_wheat'] });
p('寧不語', '不說話的劍客', 'woman,sect,sword,veil,indigo', [101.2, 40.8, 1.6], ['對方看了你一眼，在地上寫了一個「早」字。', '對方指了指天，又指了指你，搖搖頭。大概是說：要下雨，你沒帶傘。'], { zone: '劍場', duel: [1.45, 'sw', [200, 500], '（對方把劍橫在胸前，點了點頭）', '（對方看著自己的劍，笑了。這是你第一次看見。）', '（對方替你撿起了劍）'], like: ['mint', 'it_44'] });
p('玉衡', '執法弟子', 'woman,sect,silver,sword', [20.9, 22.1, -2.6], ['「禁飛、禁鬥、禁喧嘩。禁餵池子裡的魚。」', '「我抓過最難抓的人，是我自己。那天我遲到了。」'], { zone: '洗靈池', duel: [1.25, 'sw', [80, 200], '這是考校，不是私鬥。記清楚。', '記你一功。', '記你一過。'], er: ['kill', 'find'], like: ['qingcha'] });
p('宋千鈞', '執法隊長', 'man,big,sect,black,sabre', [26, 24.5, -2.2], ['「規矩不是拿來壓人的。是拿來讓力氣小的人，也敢說話的。」', '「上個月誰在大殿頂上烤兔子，我知道。我在等他自己說。」'], { zone: '洗靈池', duel: [1.4, 'jw', [150, 400], '千鈞一刀，只使七分力。', '好，下次我使十分。'], er: ['kill', 'kill', 'parcel'], pal: 1, like: ['tigerBone', 'hareMeat'] });

// ═══════════════ 寒潭・楓谷・後山・摘星樓 ═══════════════
p('霜兒', '守潭弟子', 'woman,young,sect,palegreen', [-73.5, 151, -2.4], ['「小聲一點，它在睡覺。……誰？潭啊。」', '「冷？習慣就好。我去年還種活了一株辣椒，雖然只有一根。」'], { zone: '寒潭', er: ['mat', 'kill'], erMat: [['herb', 5], ['wood', 8]], duel: [1.2, 'jn', [60, 150], '別踩碎冰面。', '冰沒碎，我碎了。'], heal: 8, like: ['crop_firefruit', 'wood'] });
p('漁隱', '湖邊釣叟', 'oldman,douli,suoyi,rod', [-79, 12.6, -1.5], ['「釣了三十年，沒釣上過想釣的那條。」', '「梅圃那邊……花開得可好？我隨便問問。」'], { zone: '碧玉湖', pose: 'idle', shop: [['spiritFish', 30]], swap: [['hareMeat', 3, 'spiritFish', 1, 3]], swapSay: '「這湖裡的魚嘴刁，只認新鮮兔肉。你帶餌來，我分你魚。」', er: ['mat', 'letter'], erMat: [['bamboo', 4], ['spiderSilk', 3]], like: ['bamboo', 'qingcha'] });
p('葉紅箋', '畫師弟子', 'woman,young,sect,redsash,scholar', [139, -106, 2], ['「紅色有四十種。這棵樹上就有三十一種。」', '「別動！……好了，你剛才的表情，畫下來了。不給看。」'], { zone: '落霞楓谷', er: ['find', 'mat', 'parcel'], erMat: [['q_ember_leaf', 1], ['honeysuckle', 4]], game: 'riddle', buy: [['q_ember_leaf', 15, 6], ['q_maple_core', 18, 4]], like: ['q_ember_leaf'] });
p('柳拂衣', '御獸弟子', 'man,young,sect,ochre,headband', [152, -100, -2.2], ['「別怕，牠只是想聞聞你。……牠好像不喜歡你。」', '「我聽得懂狼叫。牠們大部分時間都在抱怨天氣。」'], { zone: '落霞楓谷', er: ['kill', 'mat'], erMat: [['hareMeat', 5], ['wolfFang', 3]], pal: 1, swap: [['hareMeat', 5, 'it_40', 1, 2]], duel: [1.15, 'mo', [60], '我一個人打。牠們不幫忙，公平。', '牠們說你還行。'], like: ['hareMeat', 'it_40'] });
p('胡巡山', '巡山弟子', 'man,sect,spear,suoyi', [-15.8, 136.8, .6], ['「這條路我走了八百遍。第八百零一遍，還是會摔在同一個地方。」', '「後山東邊別去。……西邊也別。算了，你跟著我吧。」'], { zone: '後山', er: ['kill', 'kill', 'find'], pal: 1, duel: [1.15, 'jw', [50, 120], '巡山的把式，粗得很。', '行！夜裡巡山，不用擔心你了。'], buy: [['wolfFang', 9, 12], ['boarHide', 11, 10], ['tigerBone', 90, 3]], like: ['ration', 'tigerBone'] });
p('田七', '藥田弟子', 'man,young,sect,douli,basket', [2, 134, -.4], ['「我叫田七，我種田七。別笑，我弟叫黃連。」', '「藥草最怕的不是蟲，是有人踩著它說『這裡風景真好』。」', '「東坡的靈藥園看過沒有？一圈白牆那個。畦裡的別動，路邊野的隨你採。」'], { zone: '後山藥田', er: ['mat', 'kill'], erMat: [['fert_spirit', 1], ['herb', 6]], shop: [['tr_01', 13], ['tr_02', 60], ['herb', 5]], swap: [['fert_spirit', 2, 'tr_02', 1, 1], ['herb', 12, 'tr_01', 2, 2]], like: ['fert_spirit'] });
p('孟採薇', '採藥師姐', 'woman,young,sect,palegreen,basket', [8, 142, -1.8], ['「懸崖上那株，我看了三年。今年它終於開花了。」', '「採藥要留根。做人也是。」', '「靈藥園牆根的野草，採了過一陣又冒出來。它們比我們有耐心。」'], { zone: '後山藥田', heal: 10, er: ['mat', 'kill', 'letter'], buy: [['honeysuckle', 6, 12], ['tr_01', 12, 6]], dan: 5, bet: [30, 60], like: ['mint', 'tr_01'] });
p('星闌', '觀星弟子', 'woman,sect,indigo,silver', [-202.7, -22.3, -1.6], ['「昨夜有一顆星往東走了三寸。你最近是不是要出遠門？」', '「看星星的人，最怕天亮。」'], { zone: '摘星樓', game: 'riddle', buff: ['bless', 12, '替我看看運勢', '「大吉。……別問我為什麼猶豫了一下。」'], er: ['letter', 'find'], like: ['it_50', 'tr_25'] });

// ═══════════════ 煙雨鎮 ═══════════════
const T = (id, name, title, look, lines, o) => p(name, title, look, 'town:' + id, lines, Object.assign({ er: ['letter', 'mat', 'find', 'parcel'], like: ['qingcha', 'herb'] }, o));
T('washer', '胡三嬸', '洗衣', '', ['「這河水清，衣裳洗得白。心裡有事，也能拿來搓一搓。」', '「聽說沈家的孩子要上山了？哎呀，就是你呀！」'], { like: ['mint'] });
T('fisher', '姜老釣', '漁翁', '', ['「噓——魚要上鉤了。……好，你把牠嚇跑了。」', '「雲海底下也有魚，你信不信？」'], { swap: [['hareMeat', 2, 'spiritFish', 1, 1]], swapSay: '「缺餌。山裡的兔肉最好，魚聞見了，連我在旁邊都不管。」', like: ['bamboo'], er: ['mat'] });
T('kid1', '虎子', '孩童', '', ['「仙人！仙人會飛！你會不會？」', '「我長大也要上山學劍！我已經有木棍了！」'], { game: 'rps', er: ['find'], like: ['crop_peach', 'oldCoin'] });
T('kid2', '妞妞', '孩童', '', ['「捉迷藏，你當鬼！」', '「橋那頭有賣糖人的！我只是告訴你一聲。」'], { game: 'rps', er: ['find'], like: ['crop_peach', 'oldCoin'] });
T('peddler', '賈三郎', '挑擔貨郎', '', ['「針頭線腦、胭脂水粉——還有一樣好東西，便宜賣你。」', '「一根扁擔走三縣，靠的不是肩膀，是臉皮。」'], { shop: [['mint', 4], ['ration', 4], ['it_43', 12], ['it_44', 9], ['rn_que', 9], ['rn_yuan', 8], ['rn_lian', 8], ['rn_pushan', 6], ['rn_moshi', 7], ['rn_shu', 11], ['cs_kucha', 5], ['cs_yunwu', 14]], buy: [['foxPelt', 13, 5], ['harePelt', 5, 10]], swap: [['oldCoin', 2, 'it_43', 1, 2]] });
T('scholar', '孟懷玉', '書生', '', ['「小橋流水人家……此句當真寫的是這裡。」', '「仙門收徒，不考文章麼？那我考什麼？」'], { game: 'riddle', like: ['qingcha', 'oldCoin'] });
T('chess1', '杜棋癡', '棋友', '', ['「觀棋不語真君子。……你怎麼真的不說？我這步到底該不該走？」'], { game: 'riddle' });
T('chess2', '公孫老', '棋友', '', ['「老夫這條大龍，活了！」', '「後生，下棋和打架一個道理：先想好怎麼收場。」'], { teach: ['「你走路太急，出拳也急。慢一步，看清楚三步。」'], like: ['qingcha'] });
T('flower', '白小蘭', '賣花姑娘', '', ['「買枝花吧，剛摘的白蘭。」', '「煙雨天，花香得最久。人也是，淋過雨的，心裡最香。」'], { shop: [['honeysuckle', 5], ['mint', 4]], buy: [['honeysuckle', 4, 12]], like: ['honeysuckle'] });
T('umbrella', '紀煙', '撐傘女子', '', ['「這雨，下得人心都軟了。」', '「我每天走三遍這條街。第三遍的時候，總有人在橋上看我。」'], { er: ['letter', 'find'] });
T('trainee1', '陳大壯', '武館弟子', '', ['「師父說，馬步要紮穩。我紮了一上午，他忘了叫我起來。」'], { er: ['mat', 'kill'], like: ['hareMeat'] });
T('trainee2', '羅小武', '武館弟子', '', ['「再來！……啊，你不是大壯。你也是來學武的？」'], { er: ['kill'], like: ['hareMeat'] });
T('watchman', '梆子叔', '更夫', '', ['「天乾物燥，小心火燭——」', '「三更天的鎮子，只有我、貓，和橋下的那個。……橋下的誰？哈哈，早些歇著吧。」'], { night: 1, er: ['kill', 'find'], like: ['ration'] });
T('washer2', '趙二嫂', '洗衣', '', ['「我家那口子，衣裳一天能髒三件。你說他去哪兒滾的？」']);
T('washer3', '菱角婆', '洗菜', '', ['「今兒的菱角新鮮，晚上煮來下酒。」', '「河埠頭的石階滑，小心些。我孫子都摔過三回了。」'], { buff: ['farm_meal', 6, '嚐一碗菱角', '「燙！吹一吹再吃！」'], swap: [['hareMeat', 2, 'crop_veg', 1, 2]] });
T('washer4', '蘭嫂', '洗衣', '', ['「織布的林大娘，手比年輕人還快。我就只會洗。」'], { swap: [['harePelt', 2, 'pill_11', 1, 2]] });
T('fruitSeller', '桂花嫂', '果販', '', ['「枇杷、楊梅，剛從山腳摘的！」', '「嚐一顆？不甜不要錢。甜的話……你看著給。」'], { shop: [['crop_peach', 76], ['seed_peach', 22], ['cs_hulu', 6], ['cs_song', 6], ['cs_fuling', 8], ['cs_guoniang', 10]], buff: ['ration', 2, '買兩顆楊梅', '「酸吧？酸才開胃！」'] });
T('umbrellaSeller', '余老傘', '傘匠', '', ['「煙雨天，一把油紙傘少不得。」', '「桐油刷三遍。第一遍防水，第二遍防風，第三遍防人說閒話。」'], { swap: [['bamboo', 8, 'ration', 4, 2]], buy: [['bamboo', 3, 25]], er: ['mat'], erMat: [['bamboo', 6]], like: ['bamboo'] });
T('fanSeller', '蘇小扇', '賣扇姑娘', '', ['「團扇、摺扇，都是自家糊的。」', '「扇面上的荷花，是我娘畫的。她看不見以後，畫得更好了。」'], { swap: [['bamboo', 5, 'mint', 3, 2]], erMat: [['bamboo', 4], ['honeysuckle', 3]] });
T('bunSeller', '包大有', '包子鋪', '', ['「包子剛出籠，熱乎著呢！」', '「肉包兩文，菜包一文。素餡的那個……是我忘了放肉。」'], { shop: [['ration', 2]], buff: ['food', 5, '來一籠包子', '「慢點！噎著了可不算我的！」'], buy: [['hareMeat', 5, 12]], erMat: [['hareMeat', 3], ['boarHide', 1]], like: ['hareMeat'] });
T('stroll1', '程公子', '遊人', '', ['「好一條玉帶河。可惜我不會寫詩，只會說『好』。」'], { game: 'pot', like: ['antiqueCoin'] });
T('stroll2', '方晴', '遊人', '', ['「我叫方晴，走到哪兒，哪兒下雨。」']);
T('stroll3', '牛二', '過橋漢', '', ['「這橋我走了一千遍，就有一千個人叫我『借過』。」'], { er: ['kill', 'mat'], game: 'rps' });
T('stroll4', '春娘', '新媳婦', '', ['「過了橋就是娘家，走慣了。」', '「這籃子裡是給我娘的。我婆婆不知道。你也不知道。」'], { er: ['parcel', 'letter'] });
T('teaGuest1', '崔半壺', '茶客', '', ['「一壺茶我只喝半壺。剩下半壺，留給聊得來的人。」'], { buff: ['tea', 1, '陪他喝半壺茶', '「好！終於有人喝完了。」'] });
T('teaGuest2', '溫老先生', '茶客', '', ['「教了四十年書，學生裡有做官的，有做賊的。做賊的那個，逢年過節都來看我。」'], { game: 'riddle', teach: ['「讀書和練武都一樣：第一遍要慢，第二遍要更慢。」'] });
T('teaGuest3', '柳快嘴', '說書人', '', ['「話說那雲夢宗開山祖師，一劍斷雲……」', '「欲知後事如何——得加一壺茶。」'], { er: ['find', 'letter', 'kill'], like: ['qingcha'] });
T('kid3', '豆芽', '孩童', '', ['「井裡有月亮！我要把它撈起來！」'], { game: 'rps', er: ['find'], like: ['oldCoin'] });
T('kid4', '石頭仔', '孩童', '', ['「我們在比誰丟的石子響！你也來！」'], { game: 'rps', er: ['find'], like: ['oldCoin'] });
T('porter', '鐵肩老何', '挑夫', '', ['「借過——擔子重！」', '「這一擔是送去客棧的米。一粒都不能少，掌櫃的會數。」'], { er: ['parcel', 'mat', 'kill'], erMat: [['wood', 8]], like: ['ration'] });
T('farmer', '田大樹', '農夫', '', ['「春雨貴如油，田裡的秧該插了。」', '「出了西柵門就是青冥林。我爹說，林子會認人。」'], { shop: [['seed_rice', 6], ['seed_veg', 4], ['seed_yam', 8]], er: ['kill', 'mat'], like: ['fert_spirit'] });
T('westWalker', '徐二娘', '鄰里', '', ['「東家長西家短，我可從來不說。你坐下，我慢慢跟你講。」'], { er: ['letter', 'letter', 'parcel'] });
T('oldWalker', '沈九公', '老翁', '', ['「老了，走兩步歇三步。」', '「這鎮子，我看了七十年，越看越好看。人也一樣，看久了都好看。」'], { teach: ['「年輕時我也打過虎。……好吧，是貓。但是很大的貓。」老人教你怎麼站，才不容易被撲倒。'] });
T('night1', '老馬', '晚歸的行商', '', ['「客棧的黃酒，暖身子。路上的事，不提。」'], { night: 1, buy: [['wolfFang', 8, 10], ['boarHide', 10, 8]], er: ['kill'] });
T('night2', '小六子', '跑堂', '', ['「客官裡邊請——哦，是你呀。那自己找地方坐。」'], { night: 1, buff: ['food', 6, '叫一碗酒釀圓子', '「掌櫃的，記在……好好，付現的。」'] });
T('night3', '葛不眠', '夜坐的老者', '', ['「睡不著，就出來坐坐。河睡得比我晚。」'], { night: 1, game: 'riddle' });
T('night4', '陸聽雨', '書生', '', ['「夜雨剪春韭……我想吃韭菜盒子了。」'], { night: 1, game: 'riddle' });
T('lamp1', '燈叔', '提燈人', '', ['「夜路黑，跟著燈走。」'], { night: 1, er: ['find', 'kill'] });
T('lamp2', '小螢', '提燈姑娘', '', ['「給爹送燈去。燈籠是我自己糊的，好看麼？」'], { night: 1, er: ['parcel', 'find'], like: ['bamboo'] });

// ═══════════════ 青州 ═══════════════
p('譚三娘', '橋頭說書人', 'woman,ochre,comb,fan', '@hongqiao', ['「昨兒說到哪兒了？哦，說到你。你還不知道你在我書裡吧？」', '「故事都是真的。只有名字是假的，價錢是活的。」'], { game: 'riddle', er: ['letter', 'find'], like: ['qingcha'] });
p('韋大江', '汴河船主', 'man,big,blue,headband', '@dock', ['「水路比陸路貴。水鬼不收錢，水匪收。」', '「船老大不能暈船。我暈。所以我站著不動。」'], { er: ['kill', 'mat', 'parcel'], shop: [['tr_18', 48], ['mt_sand', 15]], buy: [['boarHide', 12, 12], ['spiderSilk', 12, 12]], like: ['crop_rice'] });
p('冬瓜嬸', '草市菜販', 'woman,brown,headscarf,apron', '@eastmarket', ['「冬瓜冬瓜，大冬瓜！……叫我？」'], { buy: [['crop_veg', 14, 8], ['crop_yam', 24, 6], ['crop_wheat', 18, 6], ['crop_rice', 16, 6]], shop: [['seed_yam', 9], ['seed_firefruit', 24], ['seed_wheat', 6]], er: ['mat', 'letter'], like: ['fert_spirit'] });
p('柳宛', '望虹樓琵琶', 'woman,young,lilac,pearls,earring', '@tavern', ['「這一曲，彈給沒有回來的人聽。」', '「有人聽曲，有人聽人，有人只是來躲雨。都好。」'], { heal: 15, healSay: '弦聲停時，你的內息已經平順如初。', buff: ['tea', 8, '聽一曲琵琶', '「客官，曲終了。茶也涼了。」'], er: ['letter', 'parcel'], like: ['foxPelt', 'crop_peach'] });
p('褚烈', '校場教頭', 'man,big,black,beard,spear', '@drill', ['「州府的兵，三天一練。我天天練。」', '「我女兒在那邊。你打得過我，也不見得打得過她。」'], { duel: [1.3, 'jw', [100, 300], '校場無父子，只有輸贏。', '好槍法！哦，你用的不是槍？那更好！'], pal: 1, er: ['kill'], like: ['tigerBone'], off: [3, 2] });
p('褚紅纓', '教頭之女', 'woman,young,redsash,spear', '@drill', ['「我爹說女孩子不用練槍。我把他打敗了，他就不說了。」'], { duel: [1.45, 'sw', [150, 400, 'mt_spirit'], '看槍！', '再來！不，明天再來。我腿軟了。'], pal: 1, like: ['it_43', 'crop_firefruit'], off: [-4, -2] });
p('當歸', '杏林堂學徒', 'boy,palegreen,medbox', '@clinic', ['「師父讓我背藥方，我背成了菜譜。」', '「傷在哪兒？疼不疼？我輕一點……我盡量。」'], { sc: .82, heal: 6, buy: [['herb', 5, 20], ['tr_01', 12, 8]], er: ['mat', 'parcel'], erMat: [['herb', 10], ['honeysuckle', 6]], like: ['crop_peach'] });
p('鐵蛋', '鐵鋪學徒', 'boy,brown,apron,hammer', '@smithy', ['「我師父打鐵，我打下手。下手打什麼？打蚊子。」'], { sc: .85, forge: 5, bet: [40, 75], buy: [['oldIron', 8, 20]], er: ['mat', 'smith'], erMat: [['oldIron', 6]], like: ['hareMeat'] });
p('賈半仙', '廟前卦攤', 'oldman,ochre,fangjin,beard', '@temple', ['「你印堂發……亮。恭喜恭喜，二十靈石。」', '「我算天算地，沒算到今天沒帶傘。」'], { game: 'riddle', buff: ['bless', 20, '卜一卦', '「大吉大利！不準不退錢，準了也不退。」'], er: ['find', 'letter'], like: ['oldCoin'] });
p('菱歌', '鏡湖漁女', 'woman,young,blue,douli', '@lake_pier', ['「湖心有光的那天，魚都不咬鉤。它們也在看。」'], { shop: [['spiritFish', 26]], swap: [['wolfFang', 3, 'spiritFish', 2, 2]], swapSay: '「狼牙磨成鉤，掛得住大魚。你給我狼牙，我給你魚。」', er: ['kill', 'find', 'mat'], like: ['spiderSilk'] });
p('馬六', '跑單幫的鏢師', 'man,brown,headband,sabre', '@southroad', ['「一個人走鏢，賺一個人的錢，挨所有人的刀。」'], { pal: 1, er: ['parcel', 'kill'], duel: [1.2, 'jw', [80, 200], '鏢可以丟，臉不能丟。', '臉也丟了。'], buy: [['wolfFang', 10, 15]], like: ['ration', 'tigerBone'] });
p('衛不群', '演武島散修', 'man,grey,sword,douli', '@qz_arena_island', ['「不入宗門，不拜師父。輸贏自己擔，乾淨。」'], { duel: [1.55, 'sw', [300, 900, 'yh_drill'], '無門無派，無牽無掛。請。', '你有牽掛，還能這麼強。……有意思。', '回去吧，有人在等你。'], like: ['tr_55'], off: [5, 3] });
p('洛輕鴻', '演武島女修', 'woman,young,white,silver,fan', '@qz_arena_island', ['「我只跟有趣的人打。你剛才走過來的樣子，挺有趣。」'], { duel: [1.35, 'mu', [150, 450], '輕一點，我怕疼。你也會怕的。', '真的很有趣！', '唉，無趣了。'], er: ['letter', 'find'], like: ['foxPelt'], off: [-5, 4] });
p('沙里金', '西域行商', 'man,portly,ochre,gold,cap', '@qz_market', ['「朋友！好朋友！最好的朋友！買點什麼？」', '「沙漠裡一瓢水換一塊金。我帶來了金，沒帶水。」'], { shop: [['tr_22', 80], ['tr_21', 75], ['mt_spirit', 100], ['yh_drill', 160]], buy: [['foxPelt', 20, 8], ['tr_33', 55, 4], ['antiqueCoin', 120, 3]], swap: [['tr_18', 3, 'mt_spirit', 2, 1], ['mt_sand', 8, 'tr_19', 1, 1]], like: ['spiritFish'], off: [4, -3] });
