// 衣裝模板的資料表。代號一經釋出不再改名。
//   who：m 男・成人、f 女・成人、c 幼年、e 長者（同 hair_table.js 的 hairWho）。parts：部位檔（:後為子項）。slots：可染的色槽。
//   schemes：[[名稱, { 色槽: '#hex' }]…]，每套至少五組；第一組就是這套衣服出廠的顏色（colors），玩家自己染的永遠優先。
const A = ['a_main', 'a_teal', 'a_navy', 'gold', 'jade'], AH = [...A, 'hairband'];
/** 'main teal navy gold jade hairband' 六色，- 表示不改 */
const S = (...rows) => rows.map((r) => { const [n, ...c] = r.split(' '); return [n, Object.fromEntries(['a_main', 'a_teal', 'a_navy', 'gold', 'jade', 'hairband'].flatMap((k, i) => (c[i] && c[i] !== '-' ? [[k, '#' + c[i]]] : [])))]; });
/** 戰甲：main teal navy gold jade iron leather */
const SA = (...rows) => S(...rows).map(([n, c], i) => { const w = rows[i].split(' '); delete c.hairband; return [n, { ...c, iron: '#' + w[6], leather: '#' + w[7] }]; });
export const OUTFIT_TABLE = {
  w_qingci: { name: '青瓷窄袖襦裙', who: 'f', parts: ['robe_women:w_qingci'], slots: A, schemes: S('青瓷 f5f6f1 6fa79c 34596a d9c08a a5dcc4', '荷粉 fdf3f0 d98f9c 7a3f58 dcb98a f0c4c4', '天水 f3f7fb 7fa9cf 34486f cfd6e2 9fd8e8', '藕紫 f7f1f8 a48cc0 4c3a68 d9c08a c7b0e8', '秋香 fbf5e6 c99a4e 5a4030 e0c07a e0b45e', '墨荷 e6e9e6 5f7f78 2b3338 cfd6e2 8fb8a4') },
  w_xingxia: { name: '行俠短披裝', who: 'f', parts: ['robe_women:w_xingxia'], slots: AH, schemes: S('赤楓 f2ebe0 a8483f 3a3444 d8b77a 74cfaa 7d4d38', '青峰 f1f2ec 3f7f86 2f3a50 d8b77a 74cfaa 6f4a37', '夜行 cfd2da 3f4560 23242f b9c0cf 9fd8e8 3a3a46', '翠嵐 f0f0e2 5a8a58 2f4238 d8b77a 9ed08a 6b5230', '沙月 f5ecd8 b98a4c 54402f c9a76a e0b45e 8a5c3a', '雪爪 f6f7fa 8fa3bf 46506c cfd6e2 9fd8e8 5b6070') },
  w_liyi: { name: '流雲廣袖禮衣', who: 'f', parts: ['robe_women:w_liyi'], slots: A, schemes: S('緋櫻 fdf3f0 d0788a 6a2f48 dcb98a f0b8c0', '雲青 f5f7f5 5f9fa3 3a4468 d8b77a 74cfaa', '紫霞 f8f2fa 9a80c8 44306a d9c08a c7b0e8', '金桂 fdf7e6 d3a04a 6a4426 e0c07a e0b45e', '松翠 f3f6ec 6a9f74 2c4a40 d8b77a 9ed08a', '霜夜 e9edf5 7f93b8 262b44 cfd6e2 9fd8e8') },
  w_subu: { name: '素布日常裝', who: 'f', parts: ['robe_women:w_subu'], slots: A, schemes: S('藍染 f0ebdf 6f93ad 3a4a6a c9b48a a9d6c3', '柿紅 f4ebdc c07a55 5f3a34 c9a76a e0b45e', '艾綠 eef0e0 7f9f76 3f5142 c9b48a 9ed08a', '杏黃 fbf3df d0a455 6a5038 c9a76a e0b45e', '藕灰 f0ebee a68aa4 54445e cfc0b0 c7b0e8', '煙墨 e2e1de 85898f 33363f b9b4a8 a9d6c3') },
  w_fengkai: { name: '鳳翎戰鎧', who: 'f', parts: ['robe_women:w_fengkai'], slots: [...A, 'iron', 'leather'], schemes: SA('緋羽 f6f1ea b8424a 4a2434 dcb981 f0a090 5c5a66 6f3a34', '青鸞 f2f4f1 3f8a94 2c4060 d8b77a 74cfaa 4e5866 5a4a44', '霜翎 f4f6fa 7f9cc4 34436c cfd6e2 9fd8e8 7a8294 4a5068', '玄鳳 d9d6d2 54426a 241f30 d8b77a b79be0 34343e 3a2a30', '金烏 fbf3e0 d08a3a 5a3022 e8c070 e0b45e 6a5a4c 6a4028', '翠翎 f1f4e8 4f8f68 24443a d8b77a 9ed08a 4c5a54 5c4a34') },
  m_songyan: { name: '松煙長衫', who: 'm', parts: ['robe_gents:m_songyan'], slots: A, schemes: S('松煙 efeee8 66757a 2b303a d0bd92 8fc4a6', '竹青 f1f3ea 5f8a72 2c4038 d8c08a 9ed08a', '月灰 f3f5f8 8391a8 3a4460 cfd6e2 9fd8e8', '赭石 f4ecdc 9c6a4a 43302a c9a76a e0b45e', '黛藍 eef1f4 43608a 232d4a d8b77a 74cfaa', '暮紫 f1ecf2 75658f 362c4a cfc0b0 c7b0e8') },
  m_xuanjin: { name: '玄錦禮衣', who: 'm', parts: ['robe_gents:m_xuanjin'], slots: A, schemes: S('玄赤 f3ece0 9c2f36 25222c d9b36c 74cfaa', '玄青 eef2f2 2f7a80 1f2833 d8b77a 74cfaa', '紫宸 f3ecf4 7a5aa8 2a2140 e0c07a c7b0e8', '蒼藍 eef2f8 4a74b0 1e2a48 cfd6e2 9fd8e8', '墨金 f4eedc b08a3c 26231f e8c878 e0b45e', '絳雪 fbf4f0 c26a72 5c2c3a dcb98a f0b8c0') },
  e_daopao: { name: '寬袖道袍', who: 'em', parts: ['robe_gents:e_daopao'], slots: A, schemes: S('太清 f4f4ef 5b8a90 2f3f55 d8b77a 74cfaa', '玄都 eceae4 5a6068 26292f cfc0a0 8fc4a6', '杏壇 fbf3df c99a4e 5a4030 d9b36c e0b45e', '青城 f1f4e8 6a9068 2f4238 d8b77a 9ed08a', '紫府 f5f0f8 8a72b0 3a2c56 d9c08a c7b0e8') },
  e_doupeng: { name: '斗篷長衣', who: 'em', parts: ['robe_gents:e_doupeng'], slots: A, schemes: S('蒼松 f0eee4 4c6b58 2a3832 cbb27a 8fc4a6', '風雪 f3f5f8 6f83a3 2f3b58 cfd6e2 9fd8e8', '老赭 f2e8d6 8a5a3e 3c2b26 c9a76a e0b45e', '玄夜 e2e0dc 45485a 20222b c2b48e a9d6c3', '暮山 f1ebef 7a6488 372c44 cfc0b0 c7b0e8') },
  c_duanhe: { name: '交領短褐', who: 'c', parts: ['robe_child:c_duanhe'], slots: AH, schemes: S('原色 -', '青苗 f7f8ec 6fa35e 3f5a42 d8b77a 9ed08a d8a56a', '紅柿 fdf4e6 d9694a 5a3436 e0c07a e0b45e f0c27a', '海藍 f3f7fb 5a8fc4 2f4470 cfd6e2 9fd8e8 e7a57c', '藤花 f8f3fa 9a86c8 4a3c6a d9c08a c7b0e8 f0b8c0', '小雀 f8f0de a9824e 4c4034 d8b77a a9d6c3 8fb08a') },
  c_jiaao: { name: '夾襖束腳褲', who: 'c', parts: ['robe_child:c_jiaao'], slots: AH, schemes: S('原色 -', '雪梅 fdf4f2 cf5a62 6a3440 e0c07a f0b8c0 f4d9c8', '松果 f6f0e0 7d9a6a 4a4a34 d8b77a 9ed08a e0a860', '晴雪 f4f8fc 6f9fce 34508a cfd6e2 9fd8e8 f2e2d0', '柚子 fdf7e2 e0b04a 5c6a3c e0c07a a9d06a f0c890', '芋香 f8f3fa a58ac4 54446e d9c08a c7b0e8 f4d4dc') },
  c_daopao: { name: '小道袍長褲', who: 'c', parts: ['robe_gents:c_daopao'], slots: A, schemes: S('晴空 f6f7f5 6fa3c4 3a4a6a d8b77a 74cfaa', '嫩芽 f7f8ec 86b070 3f5a42 d8b77a 9ed08a', '橘燈 fdf4e4 e0934f 6a4030 e0c07a e0b45e', '桃花 fdf3f2 e09aa4 7a4458 dcb98a f0c4c4', '小紫藤 f7f3fa a08cc8 4a3c6a d9c08a c7b0e8') },
};
/** 先前就有的衣裝的配色；第一組「原色」什麼都不換，跟著體格自己的顏色 */
export const OUTFIT_SCHEMES = {
  liuyun: S('原色 -', '緋雲 fbf2ee b8505a 5a2634 d9b36c f0b8c0', '竹影 f1f4ea 5f8f66 2c4038 d8c08a 9ed08a', '紫霄 f5f0f9 8a72b8 3a2c5c d9c08a c7b0e8', '金秋 fbf4e2 c9963e 5a3a22 e0c07a e0b45e', '墨雪 e6e7ea 6f7884 24262e cfd6e2 9fd8e8'),
  xiaochuan: S('原色 -', '落霞 fdf2ea d07a5a 6a2f3c dcb98a f0c4a0 e8a0a0', '翠微 f3f6ea 5a9470 26443c d8b77a 9ed08a e0c07a', '暮藤 f6f1fa 8f7ac0 3c2e60 d9c08a c7b0e8 f0b8c0', '玄潮 dfe3ea 4f7596 1e2438 cfd6e2 9fd8e8 7f93b8', '桂月 fdf6e2 cda04a 54381f e0c07a e0b45e f0c890'),
  xingbiao: S('原色 -', '黃沙 f4ead6 b08a50 4c3a28 d0a45e - 8a5a3a', '山嵐 eef1e6 5c8a68 26382f cbb27a - 7a5a3a', '赤蹄 f4ece0 b0584a 3c2026 d9b36c - 5c3a2c', '夜馬 d8dbe2 5a6478 1e2028 b9c0cf - 4a4a56', '霜旅 f3f6fa 7fa0c0 34486a cfd6e2 - a08a78'),
  shuangque: [['原色', {}], ...[['冰月', '#f5f9fc', '#33567e', '#cfe0ec', '#9fd8e8'], ['櫻雪', '#fdf4f4', '#8a4a66', '#e2cdd2', '#f0b8c0'], ['碧霄', '#f3f8f4', '#2f5c58', '#cfdcd4', '#9ed08a'], ['紫宸', '#f7f3fb', '#54407e', '#d6cee4', '#c7b0e8'], ['玄銀', '#d8dbe4', '#20222e', '#b9c0cf', '#a9d6c3']].map(([n, a_main, a_navy, silver, jade]) => [n, { a_main, a_navy, silver, jade }])],
  wuxiu: [['原色', {}], ...SA('赤麟 f6f0e6 b03c40 402430 dcb981 e0b45e 5c545c 6f3a30', '玄鐵 d9dade 4a5468 1e2028 b9c0cf 9fd8e8 34363e 3a3436', '金獅 fbf4e2 c98f3c 54341f e8c070 e0b45e 6a5c4c 6a4028', '蒼松 f0f2e6 4c7e5c 24382f d0b67a 9ed08a 4a564e 5c4a34', '紫電 f3eefa 7a62b4 30264e d9c08a c7b0e8 545068 4a3a50')],
};
const PLAIN = S('原色 -', '赭 f2e8d6 9a6a4a 43302a c9a76a', '青 eef2ec 5f8f84 2c4440 cbb27a', '灰 e8e8e6 7d838c 33363f b9b4a8', '紫 f3eef6 8a74a8 3c3054 cfc0b0', '黃 fbf3df c99f56 5a4630 c9a76a');
export const outfitWho = (F) => (F.stage === 'child' ? 'c' : F.stage === 'elder' ? 'e' : F.sex);
/** 體格能穿的模板併進 outfits；colors＝第一組配色 */
export const withOutfits = (F) => ({ ...F.outfits, ...Object.fromEntries(Object.entries(OUTFIT_TABLE).filter(([, o]) => o.who.includes(outfitWho(F))).map(([k, o]) => [k, { ...o, colors: o.schemes[0][1] }])) });
/** 給創角頁列表：[{ id, name, slots, schemes }] */
export const outfitChoices = (F) => Object.entries(F.outfits).map(([id, o]) => ({ id, name: o.name, slots: o.slots, schemes: o.schemes || OUTFIT_SCHEMES[id] || PLAIN }));
