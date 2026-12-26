// 92-e-0-fuse-data.js — 升品升階的資料：每味材料與丹藥的品階、族類、各階最尋常的東西、升階配方（docs/modules/fuse.md）。只有資料，算法在 92-e-fuse.js。
const XX = window.XX; if (!XX) return;
const NAMES = ['', '凡品', '靈品', '玄品', '地品', '天品'], FAMS = { plant: '靈草', ore: '礦材', beast: '妖材', spirit: '靈物' };

// ---- 品階與族類：一處說了算，行囊與畫框（XX.itemIcons.grade）也照這裡 ----
const T = {
  plant: ['herb honeysuckle mint tr_01 bamboo', 'tr_02 tr_03 treeHeart q_ember_leaf', 'tr_03r tr_04 tr_06 tr_08 mj_jade', 'tr_05 tr_07 tr_10', 'tr_09 tr_11 tr_12 mj_ginseng mj_thunderfire'],
  ore: ['oldIron', 'tr_18 swordRelic', 'tr_19 tr_20 tr_22', 'tr_23 tr_24 tr_27', 'tr_25'],
  beast: ['zlMarrow wolfFang boarHide spiderSilk harePelt hareMeat', 'foxPelt toadVenom q_maple_core q_jiao_scale tr_34 mothDust craneFeather', 'tigerBone tr_33 tr_38 thunderAntler turtlePlate', 'tr_35 tr_36 tr_37 tr_39 qilinScale', ''],
  spirit: ['', 'q_sword_seal_frag bloodSigil', 'tr_21 tr_45 tr_50 mt_jp_metal mt_jp_wood mt_jp_water mt_jp_fire mt_jp_earth mt_jp_ice mt_jp_lightning mt_jp_wind mt_jp_poison_yin mt_jp_holy_zen', 'tr_46 tr_53 tr_55 tr_62 mj_moonice mj_corefire', 'tr_47 mj_jademilk mj_coldmarrow'],
  pill: ['pill_11 pill_12 pill_13 pill_41', 'pill_01 pill_02 pill_14 pill_16 pill_b1', 'pill_03 pill_04 pill_47 pill_b2', 'pill_05 pill_06 pill_45 pill_b3', 'pill_07 pill_08 pill_09 pill_10 pill_18 pill_b4']
};
const GRADE = Object.create(null), FAM = Object.create(null);
for (const f in T) T[f].forEach((s, i) => { for (const id of s.split(' ')) if (id) { GRADE[id] = i + 1; FAM[id] = f; } });
// 沒有合出配方時，各族升到這一階最尋常的東西。妖材到了天品，血肉化盡，只剩一道雷精
const PLAIN = { plant: [0, 0, 'tr_02', 'tr_06', 'tr_05', 'tr_12'], ore: [0, 0, 'tr_18', 'tr_20', 'tr_24', 'tr_25'], beast: [0, 0, 'toadVenom', 'tr_33', 'tr_36', 'tr_47'], spirit: [0, 0, 'tr_18', 'tr_21', 'tr_46', 'tr_47'], pill: [0, 0, 'pill_b1', 'pill_b2', 'pill_45', 'pill_b4'] };

// ---- 不進也不出 ----
const set = s => { const o = Object.create(null); for (const k of s.split(' ')) o[k] = 1; return o; };
const GATE = set('mj_jade mj_ginseng mj_moonice mj_corefire mj_jademilk mj_coldmarrow mj_thunderfire tr_45 tr_50 thunderAntler qilinScale');      // 築基、結丹、化嬰的主藥（秘境所出與雷麟代藥）：可升品，不可升階
const ONCE = set('tr_07 tr_09');                                                          // 一生難遇的機緣：可升品，不可升階
const QUEST = set('tr_03r q_jiao_scale q_sword_seal_frag');                                // 任務所需：都不收
const BREAK = set('pill_05 pill_06 pill_07 pill_08 pill_09 pill_10');                      // 築基、金丹、元嬰的丹：都不收
const NOOUT = set('pill_04 treeHeart tigerBone swordRelic bloodSigil tr_03');              // 可以放進去，但不會合出來：引氣丹要自己煉；殘片與血河令能直接煉成地品，放出來就跳過玄品；其餘用處太少

// ---- 配方：[編號, 名字, 三味, 成品, 成品的星（紋）, 起手就會, 謎語]。謎語空著的，書上只留一格空白 ----
const R = [
  // 凡 → 靈
  ['m01', '三草養參', 'herb honeysuckle tr_01', 'tr_02', 1, 1, '三味尋常草，同埋一處土，來年長出人形。'],
  ['m02', '紅線繫參', 'tr_01 tr_01 spiderSilk', 'tr_02', 1, 0, '採參人怕參跑了，總用一縷絲先繫住它，再去翻金創草。'],
  ['m03', '百鍊成烏', 'oldIron oldIron oldIron', 'tr_18', 1, 1, '舊鐵不嫌舊，只怕打得不夠多。'],
  ['m04', '狼牙啃鐵', 'oldIron oldIron wolfFang', 'tr_18', 1, 0, '鐵匠養的狼，老愛啃砧上的廢料，啃出來的反而硬。'],
  ['m05', '艾煙逼毒', 'herb spiderSilk spiderSilk', 'tr_34', 0, 0, '端午薰艾，牆角兩張網上的毒，都縮進了一只囊裡。'],
  ['m06', '竹林引鶴', 'bamboo bamboo zlMarrow', 'craneFeather', 0, 0, '兩竿青竹一點髓，有客穿白衣，不請自來。'],
  ['m07', '拼皮成裘', 'boarHide harePelt wolfFang', 'foxPelt', 1, 0, '山裡三樣走獸湊一湊，裁縫說，像是第四樣。'],
  ['m08', '玉兔招蟾', 'harePelt hareMeat mint', 'toadVenom', 1, 0, '月裡那隻搗薄荷，月裡另一隻就醒了。'],
  ['m09', '網中撲蛾', 'spiderSilk mint zlMarrow', 'mothDust', 0, 0, ''],
  ['m10', '狼煙點楓', 'wolfFang wolfFang herb', 'q_maple_core', 0, 0, '邊關點火，用的是狼，和一把艾。'],
  ['m11', '竹火烘葉', 'honeysuckle honeysuckle bamboo', 'q_ember_leaf', 0, 0, ''],
  // 靈 → 玄
  ['e01', '猿鶴同林', 'tr_02 treeHeart craneFeather', 'tr_06', 1, 0, '老木、老參、白羽都在，只差那隻猿，牠留了一朵花。'],
  ['e02', '鐵引天雷', 'treeHeart treeHeart tr_18', 'tr_21', 1, 0, '兩株古木中間插一根烏鐵，夏夜就別站在底下。'],
  ['e03', '踏雪尋蓮', 'tr_02 craneFeather craneFeather', 'tr_04', 0, 0, '帶一支參暖身，跟著兩根白羽往高處走。'],
  ['e04', '三毒開花', 'toadVenom tr_34 tr_34', 'tr_08', 1, 0, '兩囊蜈蚣一碗蟾，倒在地上，隔夜開了花。'],
  ['e05', '烏金走火', 'tr_18 tr_18 q_ember_leaf', 'tr_22', 1, 1, '烏鐵裹著一片焦葉回爐，出來是紅的。'],
  ['e06', '霜翎沉鐵', 'tr_18 tr_18 craneFeather', 'tr_19', 1, 0, '兩塊玄鐵壓著一支涼羽，放一晚，結了霜。'],
  ['e07', '木氣入石', 'tr_18 tr_18 treeHeart', 'tr_20', 1, 0, '礦工說，樹根扎過的鐵，敲開是青的。'],
  ['e08', '狐火結丹', 'foxPelt foxPelt q_maple_core', 'tr_33', 1, 1, '兩張狐皮圍著一顆火，火自己圓了。'],
  ['e09', '蛾歸於繭', 'mothDust mothDust mothDust', 'tr_38', 1, 0, '蛾問：我從哪裡來？三問之後，它回去了。'],
  ['e10', '斷碑養龜', 'swordRelic tr_18 toadVenom', 'turtlePlate', 0, 0, ''],
  ['e11', '古劍吐金', 'swordRelic swordRelic tr_18', 'mt_jp_metal', 1, 0, '兩截斷劍挨著一塊鐵，夜裡有人聽見吐氣。'],
  ['e12', '古木歸心', 'treeHeart treeHeart treeHeart', 'mt_jp_wood', 1, 0, '三心合一，還是那棵樹。'],
  ['e13', '蟾鶴汲水', 'toadVenom toadVenom craneFeather', 'mt_jp_water', 1, 0, '兩隻在井底，一隻在井口。'],
  ['e14', '楓火歸心', 'q_ember_leaf q_ember_leaf q_maple_core', 'mt_jp_fire', 1, 0, '兩片燒焦的葉子，找到了燒它們的那團火。'],
  ['e15', '根石歸土', 'tr_18 tr_02 treeHeart', 'mt_jp_earth', 1, 0, '一塊鐵、一支根、一段木，問它們從哪裡來，答案一樣。'],
  ['e16', '鶴唳成冰', 'craneFeather craneFeather tr_18', 'mt_jp_ice', 1, 0, ''],
  ['e17', '劍火交鳴', 'swordRelic q_maple_core tr_18', 'mt_jp_lightning', 1, 0, '斷劍敲烏鐵，火星裡有一聲悶響。'],
  ['e18', '千翎御風', 'craneFeather craneFeather craneFeather', 'mt_jp_wind', 1, 0, '一根羽毛是輕，三根羽毛是走。'],
  ['e19', '三蟲化瘴', 'tr_34 toadVenom mothDust', 'mt_jp_poison_yin', 1, 0, '多足的、多疣的、多粉的，關在一個罈子裡。'],
  ['e20', '斷劍聽經', 'tr_02 swordRelic craneFeather', 'mt_jp_holy_zen', 1, 0, ''],
  // 玄 → 地
  ['x01', '三木扶芝', 'tr_06 tr_04 tr_21', 'tr_05', 1, 1, '一花一蓮一段焦木，中間長出一朵不肯死的。'],
  ['x02', '黃龍出土', 'tr_06 tr_06 mt_jp_earth', 'tr_10', 1, 0, '紫花謝在黃土裡，兩謝之後，土裡有東西翻身。'],
  ['x03', '木火生土', 'mt_jp_wood mt_jp_fire mt_jp_earth', 'tr_10', 0, 0, '燒了木頭，剩下的是什麼？再等一等，它會長。'],
  ['x04', '金水生木', 'mt_jp_metal mt_jp_water mt_jp_wood', 'tr_05', 1, 0, '五行裡挨著的三位，最後一位最長命。'],
  ['x05', '三礦歸虛', 'tr_19 tr_20 tr_22', 'tr_23', 0, 0, '一冷一青一熱，三塊石頭放在一起，少了一塊地方。'],
  ['x06', '寒鐵飲金', 'tr_19 tr_19 mt_jp_metal', 'tr_24', 1, 0, '最冷的鐵也會渴。'],
  ['x07', '火土生金', 'mt_jp_fire mt_jp_earth mt_jp_metal', 'tr_24', 0, 0, ''],
  ['x08', '陰鐵染毒', 'tr_08 tr_19 mt_jp_poison_yin', 'tr_27', 1, 0, ''],
  ['x09', '三甲負山', 'turtlePlate turtlePlate mt_jp_earth', 'tr_37', 1, 0, '老龜說，碑不重，重的是底下的土。'],
  ['x10', '龜蛇相纏', 'turtlePlate tr_38 mt_jp_water', 'tr_35', 1, 0, '北方那位，一半是甲，一半是一條長長的影子，住在水裡。'],
  ['x11', '虎骨生丹', 'tigerBone tigerBone tr_33', 'tr_36', 1, 1, '虎骨架作爐，借狐狸一點火。'],
  ['x12', '毒桑飼蠶', 'tr_38 tr_38 tr_08', 'tr_39', 1, 0, '白蠶吃了不該吃的花，吐出來的絲是紅的。'],
  ['x13', '陰極生水', 'tr_19 mt_jp_water mt_jp_ice', 'tr_46', 1, 0, '冷到不能再冷的時候，它反而流動了。'],
  ['x14', '冥河渡花', 'tr_08 tr_08 mt_jp_water', 'tr_53', 1, 0, ''],
  ['x15', '頑石點頭', 'tr_20 mt_jp_holy_zen mt_jp_holy_zen', 'tr_62', 1, 0, '對著石頭講了兩回道，它動了一下。'],
  // 地 → 天
  ['h01', '芝龍還陽', 'tr_05 tr_05 tr_10', 'tr_12', 1, 1, '兩朵靈芝守著一條黃龍，守到第九日，火起。'],
  ['h02', '枯桑逢春', 'tr_39 tr_39 tr_05', 'tr_12', 0, 0, ''],
  ['h03', '濁水生蓮', 'tr_53 tr_27 tr_62', 'tr_11', 1, 0, '最髒的水，最黑的石，和一句真話。'],
  ['h04', '真水養蓮', 'tr_05 tr_46 tr_62', 'tr_11', 0, 0, '池子要深，水要真，旁邊立一塊有字的石頭。'],
  ['h05', '殘碑留青', 'tr_55 tr_62 tr_05', 'tr_11', 1, 0, '碑上的蓮花是劍刻的。把它還給土裡試試。'],
  ['h06', '金開虛空', 'tr_24 tr_24 tr_23', 'tr_25', 1, 1, '兩塊神鐵敲一塊虛空，掉下來的不是這裡的東西。'],
  ['h07', '三象歸宿', 'tr_35 tr_36 tr_37', 'tr_25', 1, 0, '龍、虎、龜抬頭看，天上少的那顆，正往下掉。'],
  ['h08', '蛟龍引雷', 'tr_24 tr_35 tr_46', 'tr_47', 1, 0, '龍要上天，先得有水，再得有一根釘子。'],
  // 丹：凡 → 靈
  ['p01', '三散合一', 'pill_11 pill_12 pill_13', 'pill_14', 1, 1, '止血、小還、回元，三家的話合成一句。'],
  ['p02', '培元聚靈', 'pill_41 pill_41 pill_41', 'pill_16', 1, 0, '根基打了三遍，靈氣自己來了。'],
  ['p03', '氣行足下', 'pill_13 pill_13 pill_41', 'pill_b1', 1, 0, '一口氣提著，走路就輕了；提兩口試試。'],
  ['p04', '筋骨歸元', 'pill_12 pill_12 pill_41', 'pill_01', 0, 0, '小還兩服養血，培元一服養骨。'],
  // 靈 → 玄
  ['p05', '聚靈洗脈', 'pill_16 pill_16 pill_16', 'pill_47', 1, 1, '靈氣聚得夠多，就會自己找路。'],
  ['p06', '怒血破軍', 'pill_14 pill_14 pill_b1', 'pill_b2', 1, 0, '血足了，腳快了，還缺什麼？缺一個對手。'],
  ['p07', '三關並破', 'pill_01 pill_02 pill_16', 'pill_03', 0, 0, '第一道門、第二道門的鑰匙放在一起，第三道門響了。'],
  // 玄 → 地
  ['p08', '洗脈歸龍', 'pill_47 pill_47 pill_47', 'pill_45', 1, 1, '河道洗乾淨了，龍才肯來。'],
  ['p09', '剛極而鎮', 'pill_b2 pill_b2 pill_47', 'pill_b3', 1, 0, '兩分火氣，一分清水，坐下來就是一座山。'],
  // 地 → 天
  ['p10', '黃龍還魂', 'pill_45 pill_45 pill_b3', 'pill_18', 1, 0, '龍行兩遭，龜守一回，走遠的人聽見了，回頭。'],
  ['p11', '龜息悟道', 'pill_b3 pill_b3 pill_45', 'pill_b4', 1, 1, '不動，不動，動一下。']
];
const RECIPES = R.map(a => { const inn = a[2].split(' '); return { id: a[0], name: a[1], in: inn, key: inn.slice().sort().join('+'), out: a[3], star: a[4], start: !!a[5], hint: a[6], kind: FAM[a[3]] === 'pill' ? 'pill' : 'mat', from: GRADE[inn[0]], to: GRADE[a[3]] }; });
const RMAP = Object.create(null), BYKEY = Object.create(null); for (const r of RECIPES) { RMAP[r.id] = r; BYKEY[r.key] = r; }

// ---- 靈石 ----
const COST = { mat: [0, 8, 25, 70, 200], pill: [0, 12, 45, 160, 600], pillQ: [0, 3, 8, 20], pillG: [0, 1, 2, 4, 7, 12] };      // 升階（原品階）；丹藥升品＝目標紋 × 品階

XX.fuseData = { NAMES, FAMS, GRADE, FAM, PLAIN, GATE, ONCE, QUEST, BREAK, NOOUT, RECIPES, RMAP, BYKEY, COST };
// 畫框與行囊用同一張表
const I = XX.itemIcons; if (I && I.grade) { const g0 = I.grade; I.grade = id => GRADE[id] || g0.call(I, id); }
