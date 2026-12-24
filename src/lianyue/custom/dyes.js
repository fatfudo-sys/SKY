// 介面用色票（傳統色名）與整套配色
const D = (s) => s.split(' ').map((x) => { const [n, h] = x.split('#'); return [n, '#' + h]; });
export const DYES = {
  skin: D('雪膚#fff3ee 凝脂#ffeee2 桃膚#fbdcc8 蜜膚#f3cfb4 麥膚#dca582 棕膚#b97f5c 玉青#d9ece2'),
  hair: D('霜銀#f3f4f5 墨黑#1c1b22 鴉青#29344a 栗褐#5a3b2c 茶金#c69a5e 雪青#a99bd0 緋紅#8e2b33 碧落#6aa6b8'),
  hairTip: D('冰藍#93c6de 墨黑#2a2833 櫻粉#eeb2c0 雪青#a78fdb 緋紅#c23b45 翠微#5fae93 鎏金#e0b45e 霜白#f3f4f5'),
  brow: D('煙灰#8d8790 墨黛#2f2a30 栗褐#5a3b2c 黛青#40506a 茶金#a97f4a 緋紅#7d2c33'),
  iris: D('琥珀#e59a2c 墨褐#6b5a52 湖藍#3f8fd0 翠綠#3fa873 紫晶#8a63cf 緋紅#c83b46 銀灰#93a3b8 玫粉#dd6f9a'),
  lip: D('淡櫻#d98a80 珊瑚#e0645a 正紅#b8263a 豆沙#b5646a 蜜桃#ef9179 梅紫#8a3357'),
  shadow: D('淡妝#f3a28e 桃紅#e88a94 胭脂#c8566a 金棕#c08a55 黛紫#9a7bc0 青黛#6fa5b5'),
  gold: D('古金#d8b77a 赤金#e0913f 玫瑰金#dba091 白銀#cfd6e2 玄鐵#5b6070'), silver: D('月銀#cfd6e2 古金#d8b77a 玫瑰金#dba091 玄鐵#5b6070'),
  jade: D('翡翠#74cfaa 羊脂#eceadb 冰種#9fd8e8 紫玉#b79be0 紅玉#d8606a 墨玉#3e6b5e'), hairband: D('靛藍#4c5f9a 緋紅#b53b48 翠微#3f8f7a 雪青#9a86cf 霜白#eef0f5 玄黑#2b2b36'),
};
const CLOTH = D('月白#f4f4f1 霜色#dfe8f2 藕荷#e6d3e2 緋紅#b8323f 胭脂#d9647a 鵝黃#f2d98a 琥珀#d38a3c 青碧#4c9196 天水#8fc0dc 靛青#474b6e 黛紫#6d568f 墨黑#2b2b36');
export const dyesOf = (slot) => DYES[slot] || CLOTH;
/** 整套配色：只列出要換的色槽；其餘還原 */
export const SCHEMES = {
  shuangyue: [
    ['霜月', {}], ['緋霞', { a_main: '#fbeeea', a_teal: '#cf5a66', a_navy: '#63202f' }], ['墨竹', { a_main: '#eef1e8', a_teal: '#5c8f62', a_navy: '#26352f', jade: '#9ed08a' }],
    ['紫微', { a_main: '#f4effa', a_teal: '#8d78c8', a_navy: '#3f2f63', gold: '#cfd6e2', jade: '#b79be0' }], ['金桂', { a_main: '#fdf6e4', a_teal: '#d39a3e', a_navy: '#5a3a22', jade: '#e0b45e' }], ['玄夜', { a_main: '#3a3d4e', a_teal: '#7f93b8', a_navy: '#1b1c28', gold: '#cfd6e2' }],
  ],
  susha: [
    ['素雪', {}], ['天水', { b_main: '#f1f7fb', b_veil: '#c9e2f2', b_sash: '#6fa6cf' }], ['緋紗', { b_main: '#fdf0ee', b_veil: '#f3bfc4', b_sash: '#c8455a' }],
    ['竹影', { b_main: '#f3f8f0', b_veil: '#c8e0cb', b_sash: '#5f9f7c' }], ['鵝黃', { b_main: '#fffaf0', b_veil: '#f5e3b2', b_sash: '#d9a24a' }], ['墨煙', { b_main: '#d9dbe4', b_veil: '#6a6f86', b_sash: '#2f3348', b_shoe: '#4a4d5e' }],
  ],
};
/** 整體造型（一鍵） */
export const LOOKS = [
  ['漣月', { outfit: 'shuangyue', hair: 'yunfeng', colors: {}, face: { eye: 'apricot', pts: {} } }],
  ['素影', { outfit: 'susha', hair: 'moon', colors: { hair: '#1c1b22', hairTip: '#2a2833', iris: '#6b5a52', skin: '#fff3ee', lip: '#c9696b' }, face: { eye: 'willow', pts: {} } }],
  ['凌霄', { outfit: 'shuangyue', hair: 'tail', colors: { hair: '#29344a', hairTip: '#4a6f9a', iris: '#3f8fd0', a_main: '#f2f5fb', a_teal: '#5f86bd', a_navy: '#26304e', hairband: '#4c5f9a' }, face: { eye: 'phoenix', pts: {} } }],
  ['飛天', { outfit: 'susha', hair: 'loops', colors: { hair: '#5a3b2c', hairTip: '#c69a5e', iris: '#e59a2c', b_main: '#fdf0ee', b_veil: '#f3bfc4', b_sash: '#c8455a', hairband: '#b53b48', silver: '#d8b77a', lip: '#b8263a', shadow: '#e88a94' }, face: { eye: 'peach', pts: {} } }],
];
