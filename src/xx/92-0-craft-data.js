// 92-0-craft-data.js — 煉丹、煉器的資料：品階、品質、爐、靈火、丹方與器材方、火料、五行材料（docs/modules/craft.md）。只有資料，算法在 92-a～92-d。
const XX = window.XX; if (!XX) return;

const TIER_NAMES = ['', '一階・凡品', '二階・靈品', '三階・玄品', '四階・地品', '五階・天品', '六階・仙傳'];
// 丹藥的品階：凡、黃、玄、地、天（五、六階皆天階）；各品須有相應的爐火，見 99-zdan.js
const PILL_GRADE = [0, 1, 2, 3, 4, 5, 5], PILL_NAMES = ['', '凡品', '黃品', '玄品', '地品', '天階', '天階上乘'];
const PILL_COLS = ['', '#cfd6dc', '#e9cf7c', '#5cc4ff', '#b594ff', '#ffb35c', '#ffb35c'];
const TIER_COLS = ['', '#b8c4cc', '#52d694', '#5cc4ff', '#b594ff', '#ffd666', '#ff8aa3'];

const QUALITY_META = [
  { tier: 0, id: 'norm', label: '下品', color: '#cfd6dc', gearMult: 1.0,  pillXp: 0 },
  { tier: 1, id: 'fine', label: '中品', color: '#7de3a2', gearMult: 1.15, pillXp: 15 },
  { tier: 2, id: 'sup',  label: '上品', color: '#70c4ff', gearMult: 1.32, pillXp: 40 },
  { tier: 3, id: 'perf', label: '極品', color: '#ffd86b', gearMult: 1.55, pillXp: 90 }
];

const FURNACES = {
  alchemy: [
    { lv: 1, name: '青銅藥王爐',       rate: 0,  perf: 0,    timeMult: 1.00, stones: 0,   mats: [] },
    { lv: 2, name: '翠微靈火鼎',       rate: 6,  perf: 0.04, timeMult: 0.85, stones: 120, mats: [['tr_18', 2], ['wood', 6]] },
    { lv: 3, name: '地火紫陽玉髓鼎',   rate: 12, perf: 0.09, timeMult: 0.70, stones: 360, mats: [['tr_22', 3], ['tr_45', 1]] },
    { lv: 4, name: '九龍神農混沌仙鼎', rate: 18, perf: 0.16, timeMult: 0.55, stones: 900, mats: [['tr_23', 2], ['tr_25', 1], ['tr_47', 1]] },
    { lv: 5, name: '太初抱一鼎',       rate: 22, perf: 0.20, timeMult: 0.45, stones: 2600, mats: [['mj_corefire', 2], ['tr_47', 2], ['tr_23', 3]] }
  ],
  forging: [
    { lv: 1, name: '凡鐵鍛造台',   rate: 0,  perf: 0,    timeMult: 1.00, stones: 0,   mats: [] },
    { lv: 2, name: '靈紋煉器爐',   rate: 6,  perf: 0.04, timeMult: 0.85, stones: 120, mats: [['tr_18', 3], ['it_25', 2]] },
    { lv: 3, name: '地火仙器爐',   rate: 12, perf: 0.09, timeMult: 0.70, stones: 360, mats: [['tr_20', 3], ['tr_22', 2], ['tr_45', 1]] },
    { lv: 4, name: '天劫造化神爐', rate: 18, perf: 0.16, timeMult: 0.55, stones: 900, mats: [['tr_24', 2], ['tr_25', 2], ['tr_47', 1]] },
    { lv: 5, name: '萬象歸元爐',   rate: 22, perf: 0.20, timeMult: 0.45, stones: 2600, mats: [['tr_25', 4], ['tr_47', 2], ['mt_spirit', 3]] }
  ]
};

// 強化曲線（對應 data/json/equipment_affixes_upgrade.json +1..+15）
const UPGRADE_CURVE = [
  null,
  { lv: 1,  rate: 100, stones: 25,  mat: 'it_25', qty: 1, down: false },
  { lv: 2,  rate: 100, stones: 35,  mat: 'it_25', qty: 1, down: false },
  { lv: 3,  rate: 100, stones: 48,  mat: 'it_25', qty: 2, down: false },
  { lv: 4,  rate: 93,  stones: 65,  mat: 'it_25', qty: 2, down: false },
  { lv: 5,  rate: 86,  stones: 90,  mat: 'it_25', qty: 3, down: false },
  { lv: 6,  rate: 79,  stones: 125, mat: 'it_25', qty: 3, down: false },
  { lv: 7,  rate: 72,  stones: 170, mat: 'tr_18', qty: 2, down: true },
  { lv: 8,  rate: 65,  stones: 220, mat: 'tr_18', qty: 2, down: true },
  { lv: 9,  rate: 58,  stones: 280, mat: 'tr_20', qty: 2, down: true },
  { lv: 10, rate: 52,  stones: 350, mat: 'tr_20', qty: 3, down: true },
  { lv: 11, rate: 45,  stones: 430, mat: 'tr_22', qty: 2, down: true },
  { lv: 12, rate: 38,  stones: 520, mat: 'tr_22', qty: 3, down: true },
  { lv: 13, rate: 32,  stones: 640, mat: 'tr_24', qty: 2, down: true },
  { lv: 14, rate: 26,  stones: 780, mat: 'tr_24', qty: 3, down: true },
  { lv: 15, rate: 20,  stones: 960, mat: 'tr_25', qty: 2, down: true }
];

// =====================================================================================================
// 2. 配方表：煉丹 28 方、煉器的器材 8 方。tool＝器材（出什麼是定的）；old＝從前指名鍛造的固定裝備，介面不再列出，craft(id) 仍可用
// =====================================================================================================
const RECIPES = [
  // ---- 煉丹（alchemy） ----
  { id: 'alc_01', type: 'alchemy', tier: 1, reqLv: 1,  name: '止血金創散',     out: 'pill_11', qty: 2, base: 92, stones: 8,   time: 1.4, xp: 24,  mats: [['herb', 2], ['tr_01', 1]], desc: '基礎止血外傷散劑，隨時應急。' },
  { id: 'alc_02', type: 'alchemy', tier: 1, reqLv: 2,  name: '少林小還丹',     out: 'pill_12', qty: 2, base: 88, stones: 14,  time: 1.8, xp: 32,  mats: [['tr_01', 2], ['honeysuckle', 2]], desc: '回復氣血與內力之常備良丹。' },
  { id: 'alc_03', type: 'alchemy', tier: 1, reqLv: 2,  name: '聚氣回元散',     out: 'pill_13', qty: 2, base: 88, stones: 14,  time: 1.8, xp: 32,  mats: [['mint', 3], ['tr_01', 1]], desc: '迅速補充內力真氣。' },
  { id: 'alc_04', type: 'alchemy', tier: 1, reqLv: 3,  name: '聚氣培元丹',     out: 'pill_41', qty: 2, base: 84, stones: 20,  time: 2.0, xp: 40,  mats: [['tr_01', 3], ['tr_02', 1]], desc: '低階修為丹，服下增修為並回氣。' },
  { id: 'alc_05', type: 'alchemy', tier: 2, reqLv: 4,  name: '易筋鍛骨丹',     out: 'pill_01', qty: 1, base: 80, stones: 30,  time: 2.4, xp: 56,  mats: [['tr_02', 2], ['tr_01', 3]], desc: '衝擊後天境突破丹（成功率 +25%）。' },
  { id: 'alc_06', type: 'alchemy', tier: 2, reqLv: 5,  name: '先天引氣破關丹', out: 'pill_02', qty: 1, base: 76, stones: 42,  time: 2.8, xp: 70,  mats: [['tr_03', 1], ['tr_02', 2]], desc: '衝擊先天境突破丹（成功率 +30%）。' },
  { id: 'alc_07', type: 'alchemy', tier: 2, reqLv: 5,  name: '大還丹',         out: 'pill_14', qty: 2, base: 78, stones: 36,  time: 2.5, xp: 64,  mats: [['tr_02', 2], ['herb', 3], ['toadVenom', 1]], desc: '高階急救療傷聖丹。' },
  { id: 'alc_08', type: 'alchemy', tier: 2, reqLv: 6,  name: '煉氣聚靈丹',     out: 'pill_16', qty: 2, base: 78, stones: 40,  time: 2.5, xp: 72,  mats: [['tr_06', 1], ['herb', 3]], desc: '靈品聚靈丹，提升修為與內息。' },
  { id: 'alc_09', type: 'alchemy', tier: 3, reqLv: 7,  name: '宗師意境破障丹', out: 'pill_03', qty: 1, base: 72, stones: 65,  time: 3.0, xp: 95,  mats: [['tr_03', 2], ['tr_04', 1]], desc: '衝擊武道宗師突破丹（成功率 +28%）。' },
  { id: 'alc_10', type: 'alchemy', tier: 3, reqLv: 8,  name: '開脈通玄靈丹',   out: 'pill_04', qty: 1, base: 70, stones: 80,  time: 3.2, xp: 110, mats: [['tr_04', 1], ['tr_06', 1], ['tr_07', 1]], desc: '引氣入體突破丹，助凡胎踏入仙途。' },
  { id: 'alc_11', type: 'alchemy', tier: 3, reqLv: 8,  name: '聚靈洗脈靈丹',   out: 'pill_47', qty: 1, base: 74, stones: 72,  time: 3.0, xp: 105, mats: [['tr_06', 2], ['tr_05', 1]], desc: '玄品洗脈丹，大增修為。' },
  { id: 'alc_12', type: 'alchemy', tool: 1, tier: 3, reqLv: 9,  name: '四階靈獸口糧靈丸', out: 'it_40', qty: 2, base: 78, stones: 55,  time: 2.6, xp: 90,  mats: [['ration', 3], ['tr_06', 1], ['tr_33', 1]], desc: '餵養契約靈獸提升護礦與忠誠。' },
  { id: 'alc_13', type: 'alchemy', tier: 4, reqLv: 11, name: '天地築基丹',     out: 'pill_05', qty: 1, base: 64, stones: 160, time: 3.8, xp: 180, brk: 1, mats: [['tr_06', 2], ['mj_jade', 1], ['tr_50', 1], ['tr_45', 1]], desc: '築基期必需突破大丹！四味主藥各出一處秘境（第一重）。' },
  { id: 'alc_14', type: 'alchemy', tier: 4, reqLv: 12, name: '黃龍築基修為丹', out: 'pill_45', qty: 2, base: 68, stones: 140, time: 3.5, xp: 165, mats: [['tr_10', 1], ['tr_05', 2]], desc: '地品修為丹，築基境進階利器。' },
  { id: 'alc_15', type: 'alchemy', tier: 4, reqLv: 10, name: '定心降塵丹',     out: 'pill_06', qty: 1, base: 66, stones: 140, time: 3.6, xp: 160, mats: [['tr_06', 1], ['tr_50', 1], ['tr_45', 1]], desc: '築基輔藥：心若止水，築基成功率提高。藥材出自秘境第一重。' },
  { id: 'alc_16', type: 'alchemy', tier: 6, reqLv: 18, name: '九轉還魂仙丹',   out: 'pill_18', qty: 1, base: 52, stones: 480, time: 5.0, xp: 380, mats: [['tr_12', 2], ['tr_47', 1], ['tr_50', 2]], desc: '六階仙品神丹，氣血內力全滿並暴增修為。' },

  // [秘境] 結丹、化嬰的突破丹：主藥出自秘境第二、三重（99-secret-realm.js）
  { id: 'alc_17', type: 'alchemy', tier: 5, reqLv: 14, name: '九轉凝元結金丹', out: 'pill_07', qty: 1, base: 58, stones: 380, time: 4.6, xp: 300, brk: 1, mats: [['tr_12', 1], ['tr_10', 1], ['mj_moonice', 1], ['mj_corefire', 1]], desc: '金丹期必需突破大丹！四味主藥出自秘境第二重。' },
  { id: 'alc_18', type: 'alchemy', tier: 5, reqLv: 15, name: '紫府護魂凝神丹', out: 'pill_08', qty: 1, base: 56, stones: 300, time: 4.4, xp: 280, mats: [['tr_46', 1], ['tr_50', 2], ['mj_moonice', 1]], desc: '結丹輔藥：護住神魂，結丹成功率提高。' },
  { id: 'alc_19', type: 'alchemy', tier: 6, reqLv: 17, name: '混元九轉金丹',   out: 'pill_09', qty: 1, base: 54, stones: 520, time: 5.0, xp: 380, mats: [['tr_47', 1], ['tr_12', 1], ['mj_corefire', 1]], desc: '化嬰輔藥：化嬰成功率提高。' },
  { id: 'alc_20', type: 'alchemy', tier: 6, reqLv: 18, name: '孕嬰天劫化神丹', out: 'pill_10', qty: 1, base: 52, stones: 700, time: 5.4, xp: 460, brk: 1, mats: [['mj_ginseng', 1], ['mj_jademilk', 1], ['mj_coldmarrow', 1], ['mj_thunderfire', 1]], desc: '元嬰期必需突破大丹！四味主藥出自秘境第三重。' },

  // [丹道] 四味增益丹（買賣、丹單與日常戰鬥用）
  { id: 'alc_21', type: 'alchemy', tier: 2, reqLv: 5,  name: '疾風輕身丹',     out: 'pill_b1', qty: 2, base: 80, stones: 26,  time: 2.2, xp: 58,  mats: [['mint', 3], ['tr_01', 2], ['toadVenom', 1]], desc: '十分鐘內移動 +12%、閃轉更輕。' },
  { id: 'alc_22', type: 'alchemy', tier: 3, reqLv: 8,  name: '赤焰破軍丹',     out: 'pill_b2', qty: 2, base: 73, stones: 60,  time: 2.9, xp: 100, mats: [['tr_33', 1], ['tr_02', 1], ['tr_01', 3]], desc: '十分鐘內外功、法攻 +10%。' },
  { id: 'alc_23', type: 'alchemy', tier: 4, reqLv: 12, name: '玄龜鎮岳丹',     out: 'pill_b3', qty: 2, base: 67, stones: 130, time: 3.5, xp: 170, mats: [['tr_37', 1], ['tr_10', 1], ['tr_05', 1]], desc: '十分鐘內氣血上限 +12%、減傷 +5%。' },
  { id: 'alc_24', type: 'alchemy', tier: 5, reqLv: 16, name: '太清悟道丹',     out: 'pill_b4', qty: 1, base: 57, stones: 320, time: 4.5, xp: 310, mats: [['tr_12', 1], ['tr_46', 1], ['tr_05', 2]], desc: '十五分鐘內全屬性提升，內力回復 +40%。' },

  // [青州新獸] 霧隱鶴羽、負碑龜甲（99-qz-beasts.js）
  { id: 'alc_25', type: 'alchemy', tier: 3, reqLv: 7,  name: '鶴羽輕身丹',     out: 'pill_b1', qty: 3, base: 76, stones: 48,  time: 2.6, xp: 88,  mats: [['craneFeather', 2], ['mint', 2]], desc: '以霧隱鶴羽入藥，十分鐘內移動 +12%、閃轉更輕。' },
  { id: 'alc_26', type: 'alchemy', tier: 4, reqLv: 11, name: '負碑鎮岳丹',     out: 'pill_b3', qty: 2, base: 68, stones: 120, time: 3.4, xp: 160, mats: [['turtlePlate', 2], ['tr_05', 1]], desc: '龜甲研粉入丹，十分鐘內氣血上限 +12%、減傷 +5%。' },

  // [青州築基] 噬靈鱗粉、雷紋鹿角、紫霄麟甲、古劍殘片、血河令（99-qz-remnant.js）
  { id: 'alc_27', type: 'alchemy', tier: 3, reqLv: 9,  name: '鱗粉聚靈丹',     out: 'pill_16', qty: 3, base: 74, stones: 66,  time: 2.9, xp: 102, mats: [['mothDust', 2], ['tr_05', 1]], desc: '噬靈蛾吸走的靈氣都在鱗粉裡，煉出來還給自己。提升修為與內息。' },
  { id: 'alc_28', type: 'alchemy', tier: 5, reqLv: 14, name: '麟甲引雷結金丹', out: 'pill_07', qty: 1, base: 58, stones: 380, time: 4.6, xp: 300, brk: 1, mats: [['tr_12', 1], ['tr_10', 1], ['qilinScale', 1], ['thunderAntler', 2]], desc: '金丹期必需突破大丹！以紫霄麟甲、雷紋鹿角代替秘境的兩味主藥。' },

  // ---- 煉器（forging） ----
  { id: 'frg_01', type: 'forging', old: 1, tier: 1, reqLv: 1,  name: '精鋼快意刀',     out: 'eq_wp_01', qty: 1, base: 94, stones: 10,  time: 1.6, xp: 26,  mats: [['oldIron', 3], ['wood', 2]], desc: '一階佩刀・外功 +22。' },
  { id: 'frg_02', type: 'forging', old: 1, tier: 1, reqLv: 1,  name: '粗布俠客練功勁裝', out: 'eq_rb_01', qty: 1, base: 94, stones: 10, time: 1.6, xp: 26, mats: [['boarHide', 2], ['harePelt', 2]], desc: '一階勁裝・氣血 +90、外防 +14。' },
  { id: 'frg_03', type: 'forging', tool: 1, tier: 1, reqLv: 2,  name: '精鐵淬火石',     out: 'it_25',    qty: 2, base: 90, stones: 12,  time: 1.5, xp: 28,  mats: [['oldIron', 2], ['it_50', 1]], desc: '裝備 +1~+6 淬鍊強化必備礦石。' },
  { id: 'frg_04', type: 'forging', tool: 1, tier: 1, reqLv: 3,  name: '護爐穩火符',     out: 'it_27',    qty: 2, base: 86, stones: 18,  time: 1.8, xp: 36,  mats: [['bamboo', 2], ['herb', 2], ['it_50', 1]], desc: '煉製輔材：成功率 +12%、失敗保半數材料、強化防掉階。' },
  { id: 'frg_05', type: 'forging', old: 1, tier: 2, reqLv: 4,  name: '玄鐵長劍',       out: 'eq_wp_02', qty: 1, base: 82, stones: 38,  time: 2.3, xp: 60,  mats: [['tr_18', 2], ['wolfFang', 2]], desc: '二階靈品劍・外功 +42、法攻 +25。' },
  { id: 'frg_06', type: 'forging', old: 1, tier: 2, reqLv: 5,  name: '青竹靈袍',       out: 'eq_rb_02', qty: 1, base: 82, stones: 38,  time: 2.3, xp: 60,  mats: [['bamboo', 4], ['spiderSilk', 2]], desc: '二階靈品法袍・氣血 +260、外防 +28。' },
  { id: 'frg_07', type: 'forging', tool: 1, tier: 2, reqLv: 6,  name: '陣眼定位靈石',   out: 'q2_array_stone', qty: 1, base: 78, stones: 45, time: 2.4, xp: 68, mats: [['it_50', 3], ['tr_20', 1]], desc: '點亮青州據點傳送陣眼之關鍵靈石。' },
  { id: 'frg_08', type: 'forging', old: 1, tier: 3, reqLv: 7,  name: '青竹蜂雲靈劍',   out: 'eq_wp_06', qty: 1, base: 75, stones: 85,  time: 3.0, xp: 105, mats: [['tr_20', 2], ['tr_21', 1], ['tr_18', 2]], desc: '三階靈劍・外功 +95、法攻 +170。' },
  { id: 'frg_09', type: 'forging', old: 1, tier: 3, reqLv: 8,  name: '青雲素白鶴氅法衣', out: 'eq_rb_06', qty: 1, base: 75, stones: 85, time: 3.0, xp: 105, mats: [['tr_38', 2], ['spiderSilk', 3]], desc: '三階法衣・氣血 +720、外防 +75。' },
  { id: 'frg_10', type: 'forging', old: 1, tier: 3, reqLv: 9,  name: '天師桃木雷符劍', out: 'eq_wp_07', qty: 1, base: 72, stones: 100, time: 3.2, xp: 120, mats: [['tr_21', 2], ['tr_19', 1]], desc: '玄品法劍，蘊含雷符之力。' },
  { id: 'frg_11', type: 'forging', old: 1, tier: 4, reqLv: 11, name: '玄陰離火雙儀扇', out: 'eq_wp_09', qty: 1, base: 66, stones: 175, time: 3.6, xp: 185, mats: [['tr_45', 1], ['tr_46', 1], ['tr_22', 2]], desc: '四階地品法寶雙儀扇。' },
  { id: 'frg_12', type: 'forging', old: 1, tier: 4, reqLv: 12, name: '八陣靈樞羅盤',   out: 'eq_oh_06', qty: 1, base: 65, stones: 190, time: 3.8, xp: 195, mats: [['tr_20', 2], ['tr_23', 1], ['q2_array_stone', 1]], desc: '副手法寶・法攻 +18、冷卻縮減 +4%。' },
  { id: 'frg_13', type: 'forging', old: 1, tier: 5, reqLv: 15, name: '庚金太白誅邪劍', out: 'eq_wp_14', qty: 1, base: 56, stones: 340, time: 4.5, xp: 300, mats: [['tr_24', 2], ['tr_25', 1], ['tr_47', 1]], desc: '五階天品仙劍・外功 +145、法攻 +210、暴擊 +8%。' },
  { id: 'frg_14', type: 'forging', old: 1, tier: 5, reqLv: 16, name: '星辰玄甲仙袍',   out: 'eq_rb_14', qty: 1, base: 54, stones: 360, time: 4.6, xp: 320, mats: [['tr_37', 2], ['tr_39', 2], ['tr_25', 1]], desc: '五階天品仙袍・氣血 +1180、外防 +115。' },
  { id: 'frg_15', type: 'forging', tool: 1, tier: 1, reqLv: 2,  name: '測靈符',         out: 'it_aura_talisman', qty: 2, base: 92, stones: 10, time: 1.2, xp: 24, mats: [['bamboo', 2], ['herb', 1]], desc: '揭示全圖本輪 5 分鐘靈脈潮汐倍率排行榜。' },
  { id: 'frg_16', type: 'forging', tool: 1, tier: 2, reqLv: 4,  name: '尋脈靈氣盤',     out: 'it_compass', qty: 1, base: 82, stones: 45, time: 2.2, xp: 58, mats: [['tr_18', 1], ['tr_20', 1], ['it_50', 2]], desc: '開啟 10 分鐘即時靈氣雷達與五行潮汐監測。' },
  // [equip v2] 頭 / 下 / 腳 / 飾 / 騎（靈品・玄品）
  { id: 'frg_17', type: 'forging', old: 1, tier: 2, reqLv: 4,  name: '青絲束髮玉冠', out: 'eq_hd_02', qty: 1, base: 82, stones: 36, time: 2.2, xp: 56, mats: [['bamboo', 2], ['spiderSilk', 1], ['tr_18', 1]], desc: '靈品頭冠・氣血 +130、外防 +10、暴擊 +2%。' },
  { id: 'frg_18', type: 'forging', old: 1, tier: 2, reqLv: 4,  name: '獸皮護膝裳',   out: 'eq_lg_02', qty: 1, base: 82, stones: 36, time: 2.2, xp: 56, mats: [['boarHide', 3], ['wolfFang', 1]], desc: '靈品下裳・氣血 +150、外防 +15、閃避 +2%。' },
  { id: 'frg_19', type: 'forging', old: 1, tier: 2, reqLv: 5,  name: '踏雲輕靴',     out: 'eq_ft_02', qty: 1, base: 82, stones: 40, time: 2.3, xp: 60, mats: [['harePelt', 3], ['spiderSilk', 1]], desc: '靈品鞋履・移速 +6%、閃避 +2%。' },
  { id: 'frg_20', type: 'forging', old: 1, tier: 2, reqLv: 5,  name: '清心玉墜',     out: 'eq_jw_02', qty: 1, base: 80, stones: 45, time: 2.4, xp: 62, mats: [['it_50', 2], ['tr_20', 1]], desc: '靈品佩飾・法攻 +22、冷卻縮減 +3%。' },
  { id: 'frg_21', type: 'forging', old: 1, tier: 2, reqLv: 6,  name: '林間白鹿',     out: 'eq_mt_02', qty: 1, base: 78, stones: 60, time: 2.6, xp: 70, mats: [['herb', 4], ['bamboo', 3], ['tr_18', 1]], desc: '馴養靈鹿・移速 +14%、氣血 +100。' },
  { id: 'frg_22', type: 'forging', old: 1, tier: 3, reqLv: 8,  name: '紫金流雲道冠', out: 'eq_hd_03', qty: 1, base: 74, stones: 90, time: 3.0, xp: 110, mats: [['tr_20', 1], ['tr_21', 1], ['spiderSilk', 2]], desc: '玄品道冠・氣血 +320、暴擊 +4%、冷卻縮減 +3%。' },
  { id: 'frg_23', type: 'forging', old: 1, tier: 3, reqLv: 8,  name: '雲錦百褶仙裙', out: 'eq_lg_03', qty: 1, base: 74, stones: 90, time: 3.0, xp: 110, mats: [['tr_38', 1], ['spiderSilk', 3]], desc: '玄品下裳・氣血 +360、外防 +32、閃避 +4%。' },
  { id: 'frg_24', type: 'forging', old: 1, tier: 3, reqLv: 9,  name: '凌波仙履',     out: 'eq_ft_03', qty: 1, base: 72, stones: 95, time: 3.1, xp: 115, mats: [['tr_21', 1], ['harePelt', 4]], desc: '玄品鞋履・移速 +10%、閃避 +5%。' },
  { id: 'frg_25', type: 'forging', old: 1, tier: 3, reqLv: 9,  name: '五行靈珠串',   out: 'eq_jw_03', qty: 1, base: 72, stones: 100, time: 3.2, xp: 120, mats: [['tr_19', 1], ['tr_20', 2]], desc: '玄品佩飾・外功 +20、法攻 +40、暴擊 +4%、暴傷 +10%。' },
  { id: 'frg_26', type: 'forging', old: 1, tier: 3, reqLv: 10, name: '踏雲麒麟',     out: 'eq_mt_03', qty: 1, base: 70, stones: 140, time: 3.4, xp: 140, mats: [['tr_21', 2], ['tr_22', 1]], desc: '玄品靈獸坐騎・移速 +22%、氣血 +300、閃避 +3%。' },
  { id: 'frg_27', type: 'forging', old: 1, tier: 2, reqLv: 6,  name: '鶴羽踏雲靴',   out: 'eq_ft_02', qty: 1, base: 84, stones: 42, time: 2.3, xp: 66, mats: [['craneFeather', 2], ['harePelt', 1]], desc: '以鶴羽襯底的踏雲輕靴・移速 +6%、閃避 +2%。' },
  { id: 'frg_28', type: 'forging', tool: 1, tier: 2, reqLv: 6,  name: '龜甲穩火符',   out: 'it_27',    qty: 4, base: 82, stones: 40, time: 2.2, xp: 64, mats: [['turtlePlate', 1], ['bamboo', 2]], desc: '龜甲刻符，一片可成四張護爐穩火符。' },
  { id: 'frg_29', type: 'forging', tool: 1, tier: 4, reqLv: 11, name: '殘劍回爐',     out: 'tr_24',    qty: 1, base: 72, stones: 90, time: 3.2, xp: 150, mats: [['swordRelic', 3], ['it_50', 1]], desc: '古劍殘片回爐重鍛，三片取一塊庚金太白神鐵。' },
  { id: 'frg_30', type: 'forging', tool: 1, tier: 4, reqLv: 12, name: '血煞抽絲',     out: 'tr_39',    qty: 1, base: 70, stones: 100, time: 3.4, xp: 160, mats: [['bloodSigil', 3], ['spiderSilk', 2]], desc: '煉盡血河令上的血煞，抽成一縷幽冥血蠶神絲。' }
];
const RECIPE_MAP = Object.create(null);
for (const r of RECIPES) RECIPE_MAP[r.id] = r;

// =====================================================================================================
// 3. 靈火：煉丹、煉器各一座，1–10 級。need＝升到下一級要的火力；名字與顏色給畫面用
// =====================================================================================================
const F = (name, color, color2) => ({ name, color, color2 });
const FIRES = {
  alchemy: [F('柴薪凡火', '#ff9a4a', '#ffd98a'), F('松脂明火', '#ffb347', '#fff0b0'), F('丹砂赤火', '#ff5a3c', '#ffb08a'), F('地脈橙焰', '#ff7a1f', '#ffe08a'), F('青竹文火', '#6fd08a', '#d8ffd0'),
    F('碧潭幽焰', '#35c4c0', '#c0fff4'), F('紫霞暖焰', '#b57cff', '#ffd0f4'), F('銀月素焰', '#c8d8f4', '#ffffff'), F('金烏流火', '#ffd23c', '#fffbd0'), F('太和無色火', '#f4f0ff', '#ffffff')],
  forging: [F('炭爐紅火', '#ff7a3a', '#ffc070'), F('焦石旺火', '#ff9430', '#ffe090'), F('赤銅烈火', '#ff4e2a', '#ffb080'), F('地肺熔火', '#ff6a10', '#ffe45a'), F('玄鐵藍焰', '#3f8cff', '#bfe0ff'),
    F('寒晶冷焰', '#7fe0ff', '#f0ffff'), F('雷紋紫焰', '#9a5cff', '#e4c8ff'), F('星砂銀焰', '#b8c8e8', '#ffffff'), F('日冕金焰', '#ffc020', '#fff8c0'), F('鴻蒙白焰', '#fff4e4', '#ffffff')]
};
const FIRE_NEED = [0, 12, 30, 60, 100, 160, 250, 380, 560, 800];
const FIRE_GATE = [0, 1, 1, 2, 3, 5];              // 各品要幾級火才開得了爐（凡、黃、玄、地、天）
// 火料：每份多少火力。星等再加五成／星；餵一點火力另花一枚靈石。純用靈石溫養：每點四枚
const FIRE_FUEL = { wood: .5, it_50: 3, q_ember_leaf: 6, q_maple_core: 8, crop_firefruit: 8, mt_jp_fire: 10, tr_22: 14, tr_33: 14, tr_45: 22, tr_12: 25, mj_corefire: 40, mj_thunderfire: 60 };
const FIRE_STONE = 4;

// =====================================================================================================
// 4. 煉器：選類別與品階。材料依類別分成幾路；五行材料的份量（百分點）
// =====================================================================================================
const CAT_CLASS = { sword: 'metal', sabre: 'metal', fist: 'metal', pole: 'metal', exotic: 'metal', head: 'cloth', body: 'cloth', legs: 'cloth', feet: 'cloth', jewel: 'jade', artifact: 'jade', token: 'jade', mount: 'beast' };
const GEAR_GRADE = [                                 // 凡、黃、玄、地、天
  { lv: 1, base: 97, stones: 12, time: 1.8, xp: 24 }, { lv: 3, base: 92, stones: 45, time: 2.4, xp: 48 }, { lv: 6, base: 86, stones: 130, time: 3.1, xp: 115 },
  { lv: 10, base: 78, stones: 450, time: 3.9, xp: 190 }, { lv: 15, base: 70, stones: 1250, time: 4.8, xp: 330 }
];
const GEAR_MATS = {
  metal: [[['oldIron', 2], ['it_25', 1]], [['tr_18', 2], ['it_25', 1]], [['tr_19', 1], ['tr_18', 2], ['tr_20', 1]], [['tr_24', 2], ['tr_23', 1]], [['tr_25', 2], ['tr_47', 1], ['mt_spirit', 1]]],
  cloth: [[['boarHide', 1], ['harePelt', 2]], [['spiderSilk', 2], ['boarHide', 1]], [['tr_38', 1], ['spiderSilk', 2]], [['tr_39', 1], ['tr_38', 2]], [['tr_37', 2], ['tr_39', 2], ['mt_spirit', 1]]],
  jade: [[['it_50', 1], ['bamboo', 2]], [['it_50', 2], ['tr_18', 1]], [['tr_20', 2], ['tr_21', 1]], [['tr_23', 1], ['tr_20', 3]], [['tr_25', 1], ['tr_46', 2], ['mt_spirit', 1]]],
  beast: [[['herb', 3], ['harePelt', 1]], [['herb', 4], ['wolfFang', 2]], [['tr_33', 1], ['tr_06', 1], ['wolfFang', 2]], [['tr_36', 1], ['tr_35', 1], ['tr_05', 1]], [['tr_36', 2], ['tr_12', 1], ['mt_spirit', 1]]]
};
const EL_MAT = {                                     // 材料 → [五行, 百分點]；精魄 35、主材 22、輔材 10
  tr_18: ['metal', 10], tr_24: ['metal', 22], swordRelic: ['metal', 10], bamboo: ['wood', 4], tr_21: ['wood', 22], tr_06: ['wood', 10], tr_10: ['wood', 14], tr_46: ['water', 22], tr_35: ['water', 22], lingquan: ['water', 10],
  crop_firefruit: ['fire', 10], q_ember_leaf: ['fire', 10], tr_22: ['fire', 22], tr_33: ['fire', 22], tr_45: ['fire', 22], turtlePlate: ['earth', 14], tr_37: ['earth', 22], tr_19: ['ice', 22], tr_38: ['ice', 22], mj_moonice: ['ice', 28],
  thunderAntler: ['lightning', 22], tr_47: ['lightning', 28], mj_thunderfire: ['lightning', 28], craneFeather: ['wind', 14], mothDust: ['wind', 10], toadVenom: ['poison_yin', 8], tr_34: ['poison_yin', 14], tr_08: ['poison_yin', 22], tr_27: ['poison_yin', 22], tr_53: ['poison_yin', 22],
  tr_11: ['holy_zen', 22], tr_62: ['holy_zen', 22], tr_50: ['holy_zen', 10]
};
if (XX.gearGen) for (const e of XX.gearGen.EL_IDS) EL_MAT['mt_jp_' + e] = [e, 35];

// 丹方、器譜升星：殘頁數、熟練（成了幾爐）；品階越高頁數越多、熟練要求越低
const STAR_UP = { pages: [2, 4, 8], prof: [5, 15, 40], gPages: [0, 1, 1, 1.5, 2, 2.5], gProf: [0, 1, 1, .8, .5, .3] };

XX.craftData = { TIER_NAMES, TIER_COLS, PILL_GRADE, PILL_NAMES, PILL_COLS, QUALITY_META, FURNACES, UPGRADE_CURVE, RECIPES, RECIPE_MAP, FIRES, FIRE_NEED, FIRE_GATE, FIRE_FUEL, FIRE_STONE, CAT_CLASS, GEAR_GRADE, GEAR_MATS, EL_MAT, STAR_UP };
