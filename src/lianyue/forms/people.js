// 有名有姓的人物（道侶與重要人物）：一人一筆資料，疊在體格（male.js／female.js）上。做法與欄位說明見 docs/modules/figures-form.md「人物表」。
//   用法：createAvatar({ look: { form: 'p_fang' }, weapon: PEOPLE.fang.weapon })；不會出現在創角清單（FORMS 裡不可列舉）。
//   欄位：name、age（一律 20 以上；唯一的例外是十四歲的趙小安：永遠童身童裝、不進情緣）、base 底子體格、H 目標身高（公尺，省略＝身型算出多少就多少）、build 身型倍率（同 builds.js 的一列）、
//         face 臉型（同 face_presets.js 的一列；lids／brow／nose／lips 可以寫代號，也可以直接寫一組自己的數值；mark、beard、age 寫代號）、
//         colors 色槽、hair／outfit 自己的零件 [名稱, 部位, 色槽]（或寫現成代號）、moreHair／more 同一人的其他髮型／衣裳、props 隨身物的部位、stance 站姿、gesture 小動作、clips 其他要換的動作、weapon 兵器。
import { applyBuild } from './builds.js';
import { lid } from './features.js';
import { SQUARE } from './face_presets.js';
import '../people/clips_fang.js';
import '../people/clips_lin.js';
import '../people/clips_su.js';
import '../people/clips_bai.js';
import '../people/clips_men.js';
import '../people/clips_mei.js';
import '../people/clips_zhou.js';
import '../people/clips_mo.js';
import '../people/clips_yun.js';
import '../people/clips_elders.js';
import '../people/clips_foes.js';
import '../people/clips_rivals.js';
import { FEAR } from '../people/clips_fear.js';

export const PEOPLE = {
  /* 方遠：老實寬厚。方臉平顴、垂尾溫眼、又濃又直的眉、左眉尾斷一截；倒梯形的身板背著門板寬的重劍「石頭」 */
  fang: { name: '方遠', age: 27, base: 'mAdult', H: 1.86, build: { sh: 1.17, ch: 1.13, wa: 1.03, hp: 1.0, dp: 1.09, lm: 1.13, nk: 1.12 },
    face: { shape: { apple: 1.0, inner: 3.0, socket: 4.0, zygoma: 1.8, brow: 5.0, nasion: 5.0, hollow: 0.4, chin: 3.4, chinW: 12, groove: 2.8, jaw: 3.0 }, long: 1.030, chin: 1.30, jaw: 1.14, cheek: 1.015, temple: 0.995, edge: -0.012, gap: 0.0006, eyeK: 1.14, low: -0.4, hair: { up: -0.0010, peak: 0.6 }, square: SQUARE, ear: 1.10,
      lids: { name: '方遠', ...lid(-18.4, -0.8, 22.4, -2.0, 10.4, 0.44, 9.4, 0.56), iris: [12.0, 13.0], crease: 4.0, close: 7.0, lash: [1.05, 0.6, 0.8, 0.5] },
      brow: { name: '方遠', path: [[-17.0, 21.8], [-9, 22.8], [1, 24.0], [12, 24.8], [21.5, 23.0], [31.0, 17.6]], half: 1.95, soft: 0.1, notch: [0.78, 0.055] },
      nose: { name: '方遠', h: 1.03, wide: 1.06, wing: 0.8, bridge: 1.06 }, lips: { name: '方遠', w: 1.14, up: 0.94, lo: 1.10, curve: 2.3, bow: 0.6 }, paint: { blush: 0.13, plane: 0.95, contour: 0.16, nose: 0.9, stubble: 0.18, lip: 0.62, lipC: '#cf8068' } },
    colors: { skin: '#e9c3a0', hair: '#2b2624', hairTip: '#3a302b', iris: '#8f5a30', a_navy: '#2f3f66', a_teal: '#646c70', a_main: '#ddd3bd', hairband: '#b0592f', gold: '#8f8a82' },
    hair: ['粗髻散髮', 'p_fang:hair', ['hairband']], outfit: ['靛藍短打', 'p_fang:outfit', ['a_navy', 'a_teal', 'a_main', 'hairband', 'gold']], stance: 'p_fang_idle', gesture: 'p_fang_nape', weapon: { id: 'shitou', tier: 0 } },
  /* 阿武：跑了十四年鏢。寬顴、長下巴、笑起來有紋的窄眼、鼻梁一道橫疤、青鬍影 */
  awu: { name: '阿武', age: 30, base: 'mAdult', H: 1.82, build: { sh: 1.08, ch: 1.14, wa: 1.05, dp: 1.13, lm: 1.10, arm: 1.05, nk: 1.10 },
    face: { shape: { apple: 1.2, inner: 3.6, socket: 5.0, zygoma: 5.2, brow: 6.0, nasion: 5.2, hollow: 3.0, chin: 4.2, chinW: 12, groove: 3.2, jaw: 3.2 }, long: 1.045, chin: 1.08, jaw: 1.00, cheek: 1.075, temple: 0.985, edge: -0.004, gap: 0.0000, eyeK: 1.10, low: 0.8, ear: 1.04,
      lids: { name: '阿武', ...lid(-18.8, -2.4, 23.0, 2.8, 8.8, 0.44, 7.2, 0.56), iris: [11.4, 12.2], crease: 2.8, close: 5.4, lash: [1.15, 0.35, 0.6, 0.3] },
      brow: { name: '阿武', path: [[-17.0, 21.4], [-8.5, 23.0], [1, 25.0], [11, 26.6], [20, 25.2], [30, 19.8]], half: 1.95, soft: 0.2, tufts: [[0.34, 2.6, 2.4], [0.55, 3.0, 3.6]] },
      nose: { name: '阿武', h: 1.05, wide: 1.06, wing: 0.9, bridge: 1.08 }, lips: { name: '阿武', w: 1.20, up: 0.84, lo: 1.06, curve: 3.2, bow: 0.7 }, mark: 'k_nosescar', beard: 'h_shadow', age: 'a_light', paint: { blush: 0.04, plane: 1.25, contour: 0.30, cheek: 0.60, lip: 0.72, lipC: '#b0604c', nose: 1.0, stubble: 1.35, fold: 0.42 } },
    colors: { skin: '#c08660', hair: '#231f20', hairTip: '#33292a', iris: '#6d5a2c', a_navy: '#4a5f7a', a_teal: '#d59f45', a_main: '#d6c8ac', hairband: '#6e4e34', gold: '#b08d52' },
    hair: ['隨手紮的短馬尾', 'p_awu:hair', ['hairband']], outfit: ['走鏢皮裝', 'p_awu:outfit', ['a_navy', 'a_teal', 'a_main', 'hairband', 'gold']], stance: 'p_awu_idle', gesture: 'p_awu_knot', weapon: { id: 'yanling', tier: 0 } },
  /* 青梅竹馬（男）：清爽長臉、上揚濃眉、亮眼，左邊一顆虎牙 */
  bond: { name: '青梅竹馬', age: 20, base: 'mYouth', H: 1.80, build: { s: 1, leg: 0.012, sh: 0.985, ch: 0.965, wa: 0.955, hp: 0.965, dp: 0.96, lm: 0.95, nk: 0.96 },
    face: { shape: { apple: 1.2, inner: 2.6, socket: 3.4, zygoma: 1.8, brow: 3.2, nasion: 4.8, hollow: 0.5, chin: 3.0, chinW: 9, groove: 2.4, jaw: 1.0 }, long: 1.060, chin: 1.14, jaw: 1.02, cheek: 0.975, temple: 0.975, edge: -0.003, gap: 0.0006, eyeK: 1.02, low: -1.0,
      lids: { name: '竹馬', ...lid(-17.6, -1.6, 19.8, 3.4, 11.4, 0.54, 10.8, 0.52), iris: [12.2, 13.2], crease: 3.4, close: 7.8, lash: [0.85, 0.5, 0.7, 0.8] },
      brow: { name: '竹馬', path: [[-15.5, 23.6], [-8, 24.6], [1, 26.2], [11, 28.2], [18.5, 28.9], [26.5, 27.0]], half: 1.95, soft: 0.2 },
      nose: { name: '竹馬', h: 0.90, wide: 0.98, wing: 0.3, bridge: 0.84, up: 0.0018 }, lips: { name: '竹馬', w: 1.16, up: 0.82, lo: 1.0, curve: 2.8, bow: 0.7 }, mark: 'k_fang', paint: { blush: 0.16, plane: 0.85, lip: 0.60 } },
    colors: { skin: '#f7dcc6', hair: '#3e2a22', hairTip: '#5a3c2e', iris: '#4d5a5e', a_main: '#eef1f4', a_teal: '#7f98b4', a_navy: '#4a6484', hairband: '#3e63a0', gold: '#b9c0ca', jade: '#a3d3c6' },
    hair: ['藍頭帶半長髮', 'p_bond:hair', ['hairband']], outfit: ['藍灰半袖短褂', 'p_bond:outfit', ['a_teal', 'a_main', 'a_navy', 'hairband', 'gold']], more: { sect: ['月白雲襬長衫', 'p_bond:sect', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold', 'jade']] }, stance: 'p_bond_idle', gesture: 'p_bond_ear',
    lookOf: (o) => (/white/.test(o.look) ? { outfit: 'bond_sect' } : null), weapon: (o) => ({ id: /sabre/.test(o?.look) ? 'yanling' : 'tongxing', tier: 0 }) },
  /* 林岫：清冷的執劍師姐。窄長鵝蛋臉、平直細眉、眼尾微微上揚；左手使劍，劍佩在右 */
  lin: { name: '林岫', age: 24, base: 'fAdult', H: 1.68, lefty: true, build: { sh: 1.03, ch: 0.97, wa: 0.955, hp: 0.94, dp: 0.95, lm: 0.95, arm: 1.01, nk: 0.94, head: 0.97 },
    face: { shape: { apple: 0.4, zygoma: 2.0, hollow: 0.8, brow: 1.8, nasion: 2.2, chin: 2.4, chinW: 8 }, long: 1.040, chin: 1.04, jaw: 0.95, cheek: 0.945, temple: 0.955, edge: 0, gap: -0.0010, low: 0.4,
      lids: { name: '林岫', ...lid(-19.6, -3.0, 22.6, 4.2, 8.0, 0.60, 10.2, 0.46), iris: [11.2, 12.0], crease: 3.2, close: 6.6, lash: [1.1, 1.4, 0.6, 0.7] },
      brow: { name: '林岫', path: [[-17.5, 20.6], [-9, 21.6], [1, 22.8], [12, 24.2], [21.5, 24.8], [31, 23.0]], half: 1.10, soft: 0.7 },
      nose: { name: '林岫', h: 1.02, wide: 0.82, wing: 0.1, bridge: 1.12 }, lips: { name: '林岫', w: 0.94, up: 0.90, lo: 0.94, curve: 0.5, bow: 0.8 }, paint: { blush: 0.02, plane: 0.8, lip: 0.76, lipC: '#df8285', shadow: 0.24 } },
    colors: { skin: '#fff0e8', hair: '#191a22', hairTip: '#2b2e3e', iris: '#61758d', a_main: '#f4f6f8', a_teal: '#8296ab', a_navy: '#5a6b80', hairband: '#8ea1b6', gold: '#b93a2e', silver: '#cfd6e2' },
    hair: ['高馬尾', 'p_lin:hair', ['hairband']], outfit: ['霜白長衫', 'p_lin:outfit', ['a_main', 'a_teal', 'a_navy', 'gold', 'silver']], stance: 'p_lin_idle', gesture: 'p_lin_cloth', weapon: { id: 'shuangzhi', tier: 0 } },
  /* 蘇清荷：丹房裡忙個不停的師姐。圓臉、大杏眼、左頰一個酒窩、鼻尖一抹炭灰 */
  su: { name: '蘇清荷', age: 23, base: 'fAdult', H: 1.60, build: { sh: 0.99, ch: 1.02, wa: 1.03, hp: 1.03, dp: 1.02, lm: 1.04, nk: 0.99, head: 0.99 },
    face: { shape: { apple: 3.2, inner: 2.0, zygoma: 0.4, socket: 2.4, hollow: 0, chin: 2.0, chinW: 10, groove: 1.6, jaw: 0 }, long: 0.935, chin: 1.36, jaw: 1.13, cheek: 1.025, temple: 0.985, edge: 0.005, gap: 0.0016, eyeK: 1.0, low: -1.6, one: { k_dimple: 1 }, smudge: 1,
      lids: { name: '蘇清荷', ...lid(-17.8, -2.0, 20.2, 2.0, 11.6, 0.50, 11.8, 0.52, 0.43), iris: [12.8, 14.0], crease: 4.0, close: 8.8, lash: [1, 0.7, 1.1, 1.1] },
      brow: { name: '蘇清荷', path: [[-14.5, 23.0], [-7.5, 25.6], [0, 27.2], [8, 27.4], [15, 25.8], [22, 22.0]], half: 1.45, soft: 0.8 },
      nose: { name: '蘇清荷', h: 0.86, wide: 0.94, wing: 0.2, bridge: 0.74, up: 0.0026 }, lips: { name: '蘇清荷', w: 1.18, up: 0.92, lo: 1.06, curve: 3.8, bow: 0.8 }, mark: 'k_dimple', paint: { blush: 0.20, plane: 0.35, lipC: '#ec8c78', lip: 0.74 } },
    colors: { skin: '#ffe9d9', hair: '#6a412b', hairTip: '#8d5c3c', iris: '#9a6430', a_main: '#f6efdd', a_teal: '#8fbdab', a_navy: '#4f7f73', hairband: '#e0a93c', gold: '#dba94a' }, 
    hair: ['雙環髻', 'p_su:hair', ['hairband', 'gold']], outfit: ['青瓷半臂', 'p_su:outfit', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold']], stance: 'p_su_idle', gesture: 'p_su_pat', weapon: null },
  /* 白芷：內門的毒修。瓜子臉、狐形長眼、右眼下一顆小痣，笑意總有三分不懷好意 */
  bai: { name: '白芷', age: 25, base: 'fAdult', H: 1.70, build: { sh: 0.965, ch: 0.98, wa: 0.93, hp: 1.0, dp: 0.96, lm: 0.95, arm: 1.02, nk: 0.92, head: 0.965 },
    face: { shape: { apple: 0.8, zygoma: 3.0, hollow: 1.2, socket: 3.8, chin: 2.6, chinW: 9 }, long: 1.020, chin: 1.02, jaw: 0.98, cheek: 1.0, temple: 0.985, edge: 0.003, gap: 0.0004, low: -1.2, one: { k_tear: -1 },
      lids: { name: '白芷', ...lid(-20.8, -4.6, 24.6, 7.2, 7.8, 0.64, 8.2, 0.40), iris: [11.0, 11.8], crease: 4.0, close: 6.2, lash: [1.4, 2.2, 0.7, 1] },
      brow: { name: '白芷', path: [[-16.5, 21.8], [-9, 24.8], [0, 28.2], [10, 30.8], [19, 30.2], [30.5, 24.6]], half: 1.15, soft: 0.9 },
      nose: { name: '白芷', h: 1.05, wide: 0.84, wing: 0.15, bridge: 1.10 }, lips: { name: '白芷', w: 1.06, up: 1.02, lo: 1.14, curve: 3.2, bow: 1.4 }, mark: 'k_tear', paint: { blush: 0.06, plane: 0.85, lip: 0.84, lipC: '#d3667a', shadow: 0.46 } },
    colors: { skin: '#fdeae4', hair: '#33233f', hairTip: '#573a68', iris: '#7d5fa6', a_main: '#efe9dc', a_teal: '#a98cc8', a_navy: '#2f4d43', hairband: '#8463ae', gold: '#c9ccd8' }, 
    hair: ['銀鏈粗辮', 'p_bai:hair', ['hairband', 'gold']], outfit: ['丁香斜襟', 'p_bai:outfit', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold']], stance: 'p_bai_idle', gesture: 'p_bai_pet', weapon: null },
  /* 阿蓮：聽雨茶館的茶博士。小而柔的下巴、彎彎的細長眼、淡八字眉 */
  lian: { name: '阿蓮', age: 24, base: 'fAdult', H: 1.60, build: { sh: 0.95, ch: 0.97, wa: 0.97, hp: 0.99, dp: 0.97, lm: 0.97, nk: 0.95, head: 0.985 },
    face: { shape: { apple: 2.0, inner: 2.2, zygoma: 0.6, socket: 2.6, hollow: 0, chin: 1.6, chinW: 10, groove: 1.6 }, long: 0.965, chin: 1.12, jaw: 1.03, cheek: 0.975, temple: 0.965, edge: 0.004, gap: 0.0008, low: -0.6,
      lids: { name: '阿蓮', ...lid(-18.4, -2.2, 21.8, -1.4, 7.8, 0.47, 6.4, 0.54), iris: [11.2, 11.8], crease: 4.4, close: 5.2, lash: [0.95, 0.6, 0.8, 0.9] },
      brow: { name: '阿蓮', path: [[-16.5, 25.4], [-8.5, 26.0], [0, 25.6], [9, 23.8], [18, 20.6], [27, 16.2]], half: 1.05, soft: 1 },
      nose: { name: '阿蓮', h: 0.90, wide: 0.90, wing: 0.15, bridge: 0.84, up: 0.0008 }, lips: { name: '阿蓮', w: 0.86, up: 1.06, lo: 1.16, curve: 2.8, bow: 0.9 }, paint: { blush: 0.24, plane: 0.45, lip: 0.70, lipC: '#e7938c', shadow: 0.18 } },
    colors: { skin: '#ffeadc', hair: '#3a2a24', hairTip: '#57423a', iris: '#80603f', a_main: '#f6edea', a_teal: '#9fc4cf', a_navy: '#3f5d86', hairband: '#8a6644', gold: '#a98055' },
    hair: ['竹匙低髻', 'p_lian:hair', ['hairband']], outfit: ['藍染圍裙', 'p_lian:outfit', ['a_teal', 'a_main', 'a_navy', 'gold', 'hairband']], stance: 'p_lian_idle', gesture: 'p_lian_ear', clips: { walk: 'p_lian_walk', talk: 'p_lian_talk' }, weapon: null },
  /* 青梅竹馬（女）：圓朗的臉、亮而有神的眼、神氣的粗眉 */
  bondf: { name: '青梅竹馬', age: 20, base: 'fYouth', H: 1.65, build: { leg: 0.010, sh: 1.02, ch: 0.99, wa: 0.97, hp: 0.97, lm: 1.02, nk: 0.98, head: 0.985 },
    face: { shape: { apple: 2.2, inner: 2.2, zygoma: 1.0, socket: 2.8, brow: 1.4, hollow: 0, chin: 2.0, chinW: 9, groove: 1.7, jaw: 0.6 }, long: 0.940, chin: 1.32, jaw: 1.16, cheek: 1.020, temple: 0.99, edge: -0.001, gap: 0.0008, eyeK: 1.04, low: -0.6,
      lids: { name: '青梅', ...lid(-17.6, -2.8, 20.4, 3.6, 11.2, 0.56, 10.4, 0.50, 0.44), iris: [12.6, 13.8], crease: 3.2, close: 8.4, lash: [1.05, 1.2, 0.8, 0.9] },
      brow: { name: '青梅', path: [[-15.5, 23.4], [-8, 25.2], [1, 27.2], [11, 28.8], [18.5, 28.4], [27, 24.8]], half: 1.95, soft: 0.6 },
      nose: { name: '青梅', h: 0.88, wide: 0.92, wing: 0.2, bridge: 0.78, up: 0.0016 }, lips: { name: '青梅', w: 1.18, up: 0.90, lo: 1.04, curve: 3.4, bow: 0.8 }, mark: 'k_fang', paint: { blush: 0.26, plane: 0.5, lipC: '#e88878', lip: 0.70 } },
    colors: { skin: '#fbe2cd', hair: '#4a2f24', hairTip: '#6d4634', iris: '#3f7299', a_main: '#eef1f4', a_teal: '#7f98b4', a_navy: '#4a6484', hairband: '#3e63a0', gold: '#8fab62', silver: '#cfd6e2' },
    hair: ['藍帶高馬尾', 'p_bondf:hair', ['hairband']], outfit: ['藍灰短褂', 'p_bondf:outfit', ['a_teal', 'a_main', 'a_navy', 'hairband', 'gold', 'silver']], stance: 'p_bondf_idle', gesture: 'p_bondf_band', weapon: { id: 'tongxing', tier: 0 } },
  /* 周執事：管了二十年帳。長方臉、兩道深法令紋、八字鬍、細長的眼從鏡框上緣看人 */
  zhou: { name: '周執事', age: 45, base: 'mAdult', H: 1.79, build: { sh: 0.955, ch: 0.93, wa: 0.96, hp: 0.965, dp: 0.95, lm: 0.92, arm: 1.02, nk: 0.90 },
    face: { shape: { apple: 0, inner: 3.6, socket: 4.8, zygoma: 3.6, brow: 3.0, nasion: 3.8, hollow: 3.2, chin: 3.2, chinW: 13, groove: 2.6, jaw: 1.6, naso: 1.5, bagz: 1.3, jowl: 1.2 }, long: 1.115, chin: 1.36, jaw: 1.005, cheek: 0.955, temple: 0.985, edge: -0.006, gap: -0.0006, eyeK: 0.87, low: 0.4, hair: { up: 0.0060, peak: 0.4 }, square: SQUARE, ear: 1.08,
      lids: { name: '周執事', ...lid(-18.6, -1.4, 22.0, -1.0, 7.0, 0.46, 6.8, 0.54), iris: [10.4, 11.0], crease: 3.0, close: 5.0, lash: [1.0, 0.3, 0.6, 0.3] },
      brow: { name: '周執事', path: [[-16.0, 24.6], [-8, 26.6], [1, 27.6], [11, 26.6], [20, 23.0], [29, 17.4]], half: 1.30, soft: 0.5 },
      nose: { name: '周執事', h: 1.10, wide: 0.98, wing: 0.7, bridge: 1.16 }, lips: { name: '周執事', w: 1.02, up: 0.70, lo: 0.82, curve: -0.2, bow: 0.5 }, beard: 'h_tash', age: 'a_mid', paint: { blush: 0.03, plane: 1.1, contour: 0.26, cheek: 0.52, lip: 0.56, lipC: '#b87866', nose: 0.95, stubble: 0.10, fold: 1.25, bag: 1.2, wrinkle: 1.6 } },
    colors: { skin: '#e8c9ab', hair: '#3a393d', hairTip: '#77777d', brow: '#4a484c', iris: '#5b4a3c', a_main: '#b4b8bf', a_navy: '#2e2f3a', a_teal: '#b93a2c', hairband: '#b93a2c', gold: '#b99a5e' },
    hair: ['墨方巾', 'p_zhou:hair', ['a_navy', 'hairband']], outfit: ['鴿灰長衫', 'p_zhou:outfit', ['a_main', 'a_navy', 'a_teal', 'hairband', 'gold']], stance: 'p_zhou_idle', gesture: 'p_zhou_collar', clips: { walk: 'p_zhou_walk', run: 'p_zhou_run', talk: 'p_zhou_talk' }, weapon: null },
  /* 墨長老：陣堂長老。深目鷹鼻、白眉黑鬚，眼從眉下抬起來看人 */
  mo: { name: '墨長老', age: 68, base: 'mElder', H: 1.72, build: { sh: 1.03, ch: 1.02, wa: 0.98, hp: 0.98, dp: 1.02, lm: 0.96, nk: 0.94 },
    face: { shape: { apple: 0, inner: 6.2, socket: 8.2, brow: 7.4, hollow: 5.4, zygoma: 5.8, nasion: 5.4, chin: 4.4, chinW: 11, groove: 3.0, jaw: 2.4, naso: 2.0, bagz: 2.4, jowl: 1.6 }, long: 1.075, chin: 1.10, jaw: 0.980, cheek: 0.985, temple: 0.965, edge: -0.008, gap: -0.0012, eyeK: 0.86, ear: 1.10,
      lids: { name: '墨長老', ...lid(-19.0, -3.2, 21.6, 2.2, 6.2, 0.56, 7.8, 0.50), iris: [9.8, 10.4], crease: 2.4, close: 5.0, lash: [1.0, 0.4, 0.6, 0.2] },
      brow: { name: '墨長老', path: [[-18.0, 17.2], [-9, 20.2], [1, 24.0], [12, 27.2], [22, 27.6], [32, 23.6]], half: 2.5, soft: 0.3, tufts: [[0.30, 3.0, 2.0], [0.48, 3.8, 3.4], [0.66, 4.2, 5.4], [0.82, 3.4, 6.6]] },
      nose: { name: '墨長老', h: 1.12, wide: 0.98, wing: 1.1, bridge: 1.34 }, lips: { name: '墨長老', w: 0.98, up: 0.78, lo: 0.90, curve: -1.6, bow: 0.4 }, beard: 'h_goat', age: 'a_deep', paint: { blush: 0, plane: 1.3, contour: 0.50, cheek: 0.95, lip: 0.50, lipC: '#a06a5c', fold: 1.5, bag: 2.2, shadow: 0.70, wrinkle: 3.0 } },
    colors: { skin: '#d9b79a', hair: '#2a2a32', hairTip: '#6d6f7a', brow: '#f0efec', iris: '#3a4a48', a_navy: '#22232c', a_main: '#2f3b5e', a_teal: '#4f8f7c', hairband: '#3f7a68', gold: '#8f9a72' },
    hair: ['墨色兜帽', 'p_mo:hair', ['a_navy', 'a_teal']], outfit: ['滴墨斗篷', 'p_mo:outfit', ['a_navy', 'a_main', 'a_teal', 'hairband', 'gold']], stance: 'p_mo_idle', gesture: 'p_mo_tap', clips: { cane_idle: 'p_mo_idle' }, weapon: { id: 'zhenbi', tier: 0 }, inHand: true },
  /* 雲嵐真人：雲嵐宗掌門。圓臉瞇眼、短白鬚、鬆鬆一個髻，額上常有一點沾到的顏料 */
  yunlan: { name: '雲嵐真人', age: 60, base: 'mElder', H: 1.71, build: { sh: 1.10, ch: 1.10, wa: 1.13, hp: 1.06, dp: 1.13, lm: 1.05, nk: 1.03, stoop: 0.12 },
    face: { shape: { hollow: 0, apple: 4.0, inner: 3.6, zygoma: 1.4, socket: 3.6, brow: 2.8, jowl: 3.0, chinW: 15, chin: 2.6, jaw: 0.4, naso: 1.5, bagz: 2.0 }, long: 0.985, chin: 1.46, jaw: 1.150, cheek: 1.060, temple: 1.005, edge: 0.004, gap: 0.0010, ear: 1.20, eyeK: 0.92, low: -2.0, calm: true,
      lids: { name: '雲嵐', ...lid(-18.0, -2.6, 21.0, -1.6, 6.0, 0.50, 3.8, 0.52), iris: [10.8, 11.4], crease: 4.0, close: 3.8, lash: [1.05, 0.7, 0.6, 0.4] },
      brow: { name: '雲嵐', path: [[-15.0, 24.8], [-8, 27.4], [0, 28.8], [9, 27.6], [18, 23.4], [26, 17.0]], half: 1.90, soft: 0.8, hang: [[9, 3.5], [6, 5]] },
      nose: { name: '雲嵐', h: 0.96, wide: 1.26, wing: 1.8, bridge: 0.92 }, lips: { name: '雲嵐', w: 1.10, up: 0.86, lo: 0.98, curve: 3.0, bow: 0.6 }, beard: 'h_short', age: 'a_mid', paint: { blush: 0.24, plane: 0.8, contour: 0.16, cheek: 0.20, lip: 0.62, lipC: '#cf8a76', fold: 1.15, bag: 1.9, wrinkle: 2.7 } },
    colors: { skin: '#f2d2b6', hair: '#e2e2df', hairTip: '#f5f4ef', brow: '#bdb9b0', iris: '#6d8193', a_main: '#f1e5cc', a_teal: '#93bfdb', a_navy: '#5b7ea3', hairband: '#d9b56a', gold: '#d8bd80' },
    hair: ['鬆髻插筆', 'p_yunlan:hair', ['hairband', 'leather']], outfit: ['雲團大袖', 'p_yunlan:outfit', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold']], stance: 'p_yunlan_idle', gesture: 'p_yunlan_draw', clips: { talk: 'p_yunlan_talk' }, weapon: null },
  /* 雲裳：接引弟子。柔長的臉、垂著的眼尾；左頰一道水紋似的淡疤，平日罩著面紗。不是情緣對象 */
  yun: { name: '雲裳', age: 25, base: 'fAdult', H: 1.67, build: { sh: 0.955, ch: 0.96, wa: 0.94, hp: 0.98, dp: 0.95, lm: 0.94, arm: 1.02, nk: 0.92, head: 0.965 },
    face: { shape: { apple: 1.4, inner: 2.4, zygoma: 1.2, socket: 3.2, hollow: 0.4, chin: 2.2, chinW: 8, groove: 1.8 }, long: 1.075, chin: 1.06, jaw: 0.965, cheek: 0.955, temple: 0.960, edge: 0.002, gap: 0.0006, low: -1.0, one: { k_wavescar: 1 },
      lids: { name: '雲裳', ...lid(-18.6, -0.6, 23.2, -3.4, 9.0, 0.43, 8.6, 0.58), iris: [11.8, 12.6], crease: 5.0, close: 6.8, lash: [1.05, 0.9, 1.0, 0.8] },
      brow: { name: '雲裳', path: [[-17.5, 25.6], [-9, 26.6], [1, 27.0], [12, 25.6], [22, 22.4], [32, 17.0]], half: 1.10, soft: 0.9 },
      nose: { name: '雲裳', h: 0.98, wide: 0.86, wing: 0.15, bridge: 1.02 }, lips: { name: '雲裳', w: 0.92, up: 1.12, lo: 1.24, curve: 1.8, bow: 1.0 }, mark: 'k_wavescar', paint: { blush: 0.12, plane: 0.60, lip: 0.72, lipC: '#dd8a80', shadow: 0.22 } },
    colors: { skin: '#fff0e6', hair: '#17181f', hairTip: '#2a2d3c', iris: '#5b7896', a_main: '#e4ecf7', a_teal: '#a5c3e2', a_navy: '#5a78a4', hairband: '#ea8570', gold: '#cdd7e4', silver: '#d3dbe8' },
    hair: ['紙船面紗', 'p_yun:hair', ['hairband', 'silver']], moreHair: { open: ['解開的面紗', 'p_yun:open', ['hairband', 'silver']], bare: ['不戴面紗', 'p_yun:bare', ['hairband', 'silver']] }, outfit: ['紙船帆袖', 'p_yun:outfit', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold']],
    stance: 'p_yun_idle', gesture: 'p_yun_veil', clips: { palm: 'p_yun_palm', guard: 'p_yun_guard' }, weapon: null },
  /* 慕容凌霄：愛面子的世家少爺。尖下巴、鳳眼、斜飛的眉。後來換了粗布衣，人還是那個人。不是情緣對象 */
  mu: { name: '慕容凌霄', age: 22, base: 'mYouth', H: 1.84, build: { leg: 0.024, sh: 1.03, ch: 0.98, wa: 0.93, hp: 0.95, dp: 0.95, lm: 0.95, arm: 1.01, nk: 0.94, head: 0.98 },
    face: { hair: { up: 0.0010, peak: 1.0 }, shape: { apple: 0.4, inner: 3.0, socket: 4.0, zygoma: 3.0, brow: 3.4, nasion: 3.6, hollow: 1.4, chin: 3.4, chinW: 7, groove: 2.4, jaw: 1.4 }, long: 1.080, chin: 1.03, jaw: 0.935, cheek: 0.970, temple: 0.985, edge: 0.001, gap: -0.0004, eyeK: 1.0, low: 0.2,
      lids: { name: '慕容', ...lid(-19.6, -4.6, 24.0, 6.8, 8.6, 0.62, 7.6, 0.42), iris: [11.0, 11.8], crease: 3.0, close: 6.2, lash: [1.15, 1.6, 0.6, 0.6] },
      brow: { name: '慕容', path: [[-16.5, 19.6], [-8.5, 22.0], [1, 25.4], [12, 29.6], [21, 32.4], [31.5, 32.6]], half: 1.65, soft: 0.2 },
      nose: { name: '慕容', h: 1.05, wide: 0.86, wing: 0.15, bridge: 1.16, up: 0.0006 }, lips: { name: '慕容', w: 0.96, up: 0.86, lo: 0.96, curve: 0.9, bow: 1.2 }, paint: { blush: 0.05, plane: 1.0, contour: 0.10, lip: 0.62, lipC: '#c0675f', shadow: 0.34 } },
    colors: { skin: '#fbe4d2', hair: '#0f0f14', hairTip: '#1c1d28', iris: '#a9762c', a_navy: '#2B3B69', a_main: '#efe5cf', a_teal: '#33467c', hairband: '#8a7656', gold: '#c2994c', jade: '#9fc9b4' },
    hair: ['金冠高馬尾', 'p_mu:hair', ['gold', 'jade']], moreHair: { tied: ['布條高馬尾', 'p_mu:tied', ['hairband']] }, outfit: ['藏青金線袍', 'p_mu:outfit', ['a_navy', 'a_main', 'a_teal', 'gold', 'jade']], more: { plain: ['粗布衣', 'p_mu:plain', ['a_navy', 'a_main', 'a_teal', 'hairband']] },
    stance: 'p_mu_idle', gesture: 'p_mu_praise', clips: { sword_guard: 'p_mu_guard' }, weapon: { id: 'xingque', tier: 0 } },
  /* 趙小安：外門師弟，十四歲，唯一一位未成年：童身童裝，永遠不進情緣。圓臉、招風耳、門牙有縫、鼻頭曬得發紅 */
  zhao: { name: '趙小安', age: 14, base: 'mChild', H: 1.50, build: { leg: 0.030, sh: 1.0, wa: 0.96, lm: 0.93, nk: 0.84, head: 0.945 },
    face: { shape: { apple: 3.4, inner: 1.8, socket: 1.8, zygoma: 0.6, brow: 0.6, chin: 1.8, chinW: 11, jaw: 0.2 }, long: 1.045, chin: 1.28, jaw: 1.05, cheek: 1.025, edge: 0.003, gap: 0.0014, ear: 1.42, eyeK: 0.98, low: -1.2,
      lids: { name: '小安', ...lid(-16.8, -2.4, 19.0, 0.2, 11.6, 0.50, 10.6, 0.52, 0.46), iris: [11.8, 12.8], crease: 3.0, close: 7.8, lash: [0.75, 0.3, 0.5, 0.4] },
      brow: { name: '小安', path: [[-14.0, 24.4], [-7, 26.6], [0, 27.8], [8, 27.6], [15.5, 25.4], [22, 22.0]], half: 1.75, soft: 0.3 },
      nose: { name: '小安', h: 0.92, wide: 1.12, wing: 0.5, bridge: 0.70, up: 0.0022 }, lips: { name: '小安', w: 1.26, up: 0.90, lo: 1.0, curve: 3.8, bow: 0.5, grin: 3.4 }, mark: 'k_sun', paint: { blush: 0.22, nose: 0.6 } },
    colors: { skin: '#f6d3b2', hair: '#3a2a20', hairTip: '#5c4230', iris: '#6a4a2c', a_main: '#ebe6d6', a_teal: '#8aa65a', a_navy: '#b38b4e', hairband: '#c2a064', gold: '#8a5a34' },
    hair: ['沖天小髻', 'p_zhao:hair', ['hairband']], outfit: ['短褐與掃帚旗', 'p_zhao:outfit', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold']], more: { fixed: ['旗上的字補好了', 'p_zhao:fixed', ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold']] },
    stance: 'p_zhao_idle', gesture: 'p_zhao_cheer', clips: { walk: 'p_zhao_walk', run: 'p_zhao_run', talk: 'p_zhao_talk', guard: 'p_zhao_guard', palm: 'p_zhao_palm' }, weapon: { id: 'mujian', tier: 0 } },
  /* 玄松長老：歪向一側的老松。長臉深紋、閉眼聽；眉尾像松針一樣分岔，右手一柄松枝拂塵 */
  xuansong: { name: '玄松長老', age: 75, base: 'mElder', H: 1.79, build: { leg: 0.020, sh: 0.93, ch: 0.90, wa: 0.84, hp: 0.92, dp: 0.88, lm: 0.88, arm: 1.03, nk: 0.90, head: 0.975, stoop: 0.03 },
    face: { shape: { apple: 0, inner: 5.0, socket: 7.4, zygoma: 5.6, brow: 4.6, nasion: 3.6, hollow: 6.2, chin: 3.0, chinW: 9, groove: 2.6, jaw: 0.6 }, long: 1.125, chin: 0.96, jaw: 0.90, cheek: 0.945, temple: 0.955, edge: 0.002, gap: -0.0010, low: -1.0, ear: 1.16, calm: true,
      lids: { name: '玄松', ...lid(-18.4, -1.2, 21.6, -3.4, 7.2, 0.46, 6.2, 0.54), iris: [10.8, 11.4], crease: 4.2, close: 5.0, lash: [0.8, 0.3, 0.5, 0.3] },
      brow: { name: '玄松', path: [[-16.5, 21.2], [-8, 23.0], [1, 24.0], [11, 23.8], [20, 22.4], [28, 20.6]], half: 1.7, soft: 0.5, tufts: [[0.60, 7.5, 7.5], [0.71, 11.5, 12.0], [0.81, 10.0, 18.0], [0.89, 5.0, 21.0], [0.95, -2.0, 20.0], [0.98, -8.5, 16.0]] },
      nose: { name: '玄松', h: 1.10, wide: 0.92, wing: 0.7, bridge: 1.12 }, lips: { name: '玄松', w: 1.00, up: 0.66, lo: 0.74, curve: 1.4, bow: 0.5 }, beard: 'h_long', age: 'a_deep', paint: { cheek: 0.80, contour: 0.62, blush: 0.03, plane: 1.15, fold: 0.9, bag: 1 } },
    colors: { skin: '#e2c3a4', hair: '#dcdcd4', hairTip: '#f2f1ea', brow: '#83857c', iris: '#6a6a48', a_main: '#c6c8bf', a_teal: '#4a6353', a_navy: '#57463a', hairband: '#8a7a5c', gold: '#a48f60' },
    hair: ['松枝小髻', 'p_xuansong:hair', []], outfit: ['松針蓑披', 'p_xuansong:outfit', ['a_teal', 'a_main', 'a_navy', 'gold']], stance: 'p_xuansong_idle', gesture: 'p_xuansong_ear', clips: { palm: 'p_xuansong_palm', guard: 'p_xuansong_palm', walk: 'p_xuansong_walk', run: 'p_xuansong_run', talk: 'p_xuansong_talk' }, weapon: null },
  /* 赤陽長老：丹器峰的一尊爐。紅膛寬臉、獅鼻、火焰短鬚，鬍尖一撮永遠燒焦冒煙；叉腰大笑 */
  chiyang: { name: '赤陽長老', age: 58, base: 'mElder', H: 1.76, build: { leg: -0.016, sh: 1.12, ch: 1.17, wa: 1.33, hp: 1.15, dp: 1.24, lm: 1.17, arm: 1.0, nk: 1.17, head: 1.03, stoop: -0.09 },
    face: { shape: { apple: 3.0, inner: 3.6, socket: 5.0, zygoma: 3.6, brow: 6.4, nasion: 5.6, hollow: 0.4, chin: 3.4, chinW: 17, groove: 3.0, jaw: 2.6, jowl: 2.8 }, long: 0.985, chin: 1.40, jaw: 1.175, cheek: 1.095, temple: 1.010, edge: -0.006, gap: 0.0010, low: 0.4, ear: 1.16, square: SQUARE, hair: { up: 0.0110, peak: 0.9 },
      lids: { name: '赤陽', ...lid(-18.0, -1.4, 21.6, 0.4, 8.0, 0.48, 6.2, 0.52), iris: [10.8, 11.4], crease: 3.0, close: 6.0, lash: [1.05, 0.3, 0.6, 0.3] },
      brow: { name: '赤陽', path: [[-17.0, 21.8], [-8, 24.6], [1, 27.2], [10, 28.6], [19, 27.4], [27, 23.8]], half: 2.6, soft: 0, tufts: [[0.22, 3.6, 2.6], [0.40, 5.0, 3.8], [0.57, 6.2, 5.0], [0.73, 6.4, 6.6], [0.88, 4.6, 8.0]] },
      nose: { name: '赤陽', h: 0.98, wide: 1.72, wing: 3.4, bridge: 0.90 }, lips: { name: '赤陽', w: 1.28, up: 0.88, lo: 1.10, curve: 3.0, bow: 0.6 }, beard: 'h_flame', age: 'a_deep', paint: { blush: 0.42, plane: 1.2, contour: 0.50, cheek: 0.40, side: 1.2, nose: 1.3, fold: 1.3, bag: 1.4, stubble: 0.8 } },
    colors: { skin: '#d99a76', hair: '#74473a', hairTip: '#c69c80', brow: '#55261a', iris: '#a2602a', a_main: '#d8c6a8', a_teal: '#8e2f28', a_navy: '#3a3230', hairband: '#6a3a26', gold: '#b87a45' },
    hair: ['爐火鬃', 'p_chiyang:hair', ['hairband']], outfit: ['耐火皮袍', 'p_chiyang:outfit', ['a_teal', 'a_navy', 'a_main', 'gold']], stance: 'p_chiyang_idle', gesture: 'p_chiyang_laugh', clips: { sword_guard: 'p_chiyang_guard', walk: 'p_chiyang_walk', talk: 'p_chiyang_talk' }, weapon: { id: 'chiyangjian', tier: 0 } },
  /* 玄霜仙子：劍峰峰主。方正的下顎、低而直的眉、淺灰的眼；左眉尾結著不化的霜 */
  xuanshuang: { name: '玄霜仙子', age: 38, base: 'fAdult', H: 1.74, build: { leg: 0.018, sh: 1.05, ch: 0.97, wa: 0.95, hp: 0.95, dp: 0.95, lm: 0.95, nk: 0.96, head: 0.97 },
    face: { shape: { apple: 0.2, inner: 2.8, zygoma: 2.8, socket: 3.6, brow: 3.0, nasion: 2.8, hollow: 1.6, chin: 2.6, chinW: 15, groove: 2.0, jaw: 3.0 }, long: 1.045, chin: 1.52, jaw: 1.170, cheek: 0.985, temple: 0.985, edge: -0.012, gap: -0.0006, low: 1.0, ear: 1.0, square: [[1.445, 2.3], [1.470, 2.8], [1.500, 3.1], [1.5250, 3.1], [1.5450, 2.75], [1.572, 2.25], [1.600, 2.1]],
      lids: { name: '玄霜', ...lid(-19.4, -1.6, 22.8, 1.4, 7.0, 0.50, 8.4, 0.50), iris: [10.4, 11.0], crease: 2.6, close: 5.8, lash: [1.15, 0.9, 0.4, 0.4] },
      brow: { name: '玄霜', path: [[-17.5, 17.0], [-9, 18.0], [1, 19.2], [12, 20.6], [20.5, 21.0], [28, 19.8]], half: 1.70, soft: 0.3 },
      nose: { name: '玄霜', h: 1.06, wide: 0.90, wing: 0.2, bridge: 1.18 }, lips: { name: '玄霜', w: 1.02, up: 0.76, lo: 0.92, curve: -0.6, bow: 0.6 }, paint: { blush: 0, bag: 0.3, plane: 1.15, lip: 0.85, lipC: '#a8647c', side: 0.30, shadow: 0.34, contour: 0.24 } },
    colors: { skin: '#f3e6e2', hair: '#15171f', hairTip: '#e9f0f6', brow: '#1d2028', iris: '#b4c2cc', a_main: '#e4edf3', a_teal: '#5d7c9b', a_navy: '#1f2736', hairband: '#5d7c9b', gold: '#b9c6d2' },
    hair: ['一道霜', 'p_xuanshuang:hair', ['hairband']], outfit: ['冰錐長袍', 'p_xuanshuang:outfit', ['a_teal', 'a_navy', 'a_main', 'gold']], stance: 'p_xuanshuang_idle', gesture: 'p_xuanshuang_frost', clips: { sword_guard: 'p_xuanshuang_guard', walk: 'p_xuanshuang_walk', talk: 'p_xuanshuang_talk' }, weapon: { id: 'xuanshuangjian', tier: 0 } },
  /* 白衣女子：林岫的師父。長圓臉、惺忪的眼、眼下淡青；一根筷子盤住長髮，手裡一只紅梅酒葫蘆 */
  baiyi: { name: '白衣女子', age: 34, base: 'fAdult', H: 1.70, build: { sh: 0.98, ch: 1.0, wa: 0.99, hp: 1.01, dp: 0.98, lm: 0.98, arm: 1.02, nk: 0.94, head: 0.985 },
    face: { shape: { apple: 1.6, inner: 2.6, zygoma: 1.4, socket: 3.4, hollow: 0.5, brow: 1.4, nasion: 2.0, chin: 2.0, chinW: 11, groove: 1.8 }, long: 1.090, chin: 1.22, jaw: 1.035, cheek: 0.965, temple: 0.970, edge: 0.006, gap: 0.0008, low: -1.4,
      lids: { name: '白衣', ...lid(-19.0, -2.4, 23.0, -2.6, 6.2, 0.44, 7.6, 0.52), iris: [11.8, 12.4], crease: 5.0, close: 5.2, lash: [1.35, 0.8, 0.7, 0.8] },
      brow: { name: '白衣', path: [[-16.5, 24.4], [-8.5, 26.6], [0, 27.6], [10, 27.0], [19, 24.4], [28.5, 19.8]], half: 1.25, soft: 0.9 },
      nose: { name: '白衣', h: 0.98, wide: 0.90, wing: 0.2, bridge: 0.96 }, lips: { name: '白衣', w: 1.10, up: 0.96, lo: 1.14, curve: 2.4, bow: 0.8 }, mark: 'k_tired', paint: { blush: 0.22, plane: 0.7, lip: 0.72, lipC: '#c9626c', shadow: 0.30 } },
    colors: { skin: '#fae3d5', hair: '#4a3530', hairTip: '#7a5a4c', iris: '#7a5a48', a_main: '#ebe4d4', a_teal: '#a8405a', a_navy: '#6b4638', hairband: '#a8405a', gold: '#c9bca4' },
    hair: ['一根筷子', 'p_baiyi:hair', ['hairband']], outfit: ['舊白長衫', 'p_baiyi:outfit', ['a_main', 'a_teal', 'a_navy']], stance: 'p_baiyi_idle', gesture: 'p_baiyi_sip', clips: { sword_guard: 'p_baiyi_guard', walk: 'p_baiyi_walk', talk: 'p_baiyi_talk' }, weapon: { id: 'jiubaijian', tier: 0 } },
  /* 柳青霜：青嵐劍閣內門，練劍十九年。菱形臉、短眉、曬過的膚色、齊耳短髮；輸給林岫幾次，鞘上就有幾道 */
  liu: { name: '柳青霜', age: 25, base: 'fAdult', H: 1.67, build: { sh: 1.03, ch: 0.96, wa: 0.985, hp: 0.96, dp: 0.97, lm: 1.02, nk: 0.96, head: 0.98 },
    face: { shape: { apple: 1.0, inner: 3.0, zygoma: 4.0, socket: 3.2, hollow: 1.8, brow: 2.4, nasion: 2.6, chin: 3.0, chinW: 7, groove: 2.0, jaw: 0.6 }, long: 1.000, chin: 0.94, jaw: 0.950, cheek: 1.045, temple: 0.935, edge: 0.002, gap: 0.0004, low: 0.2,
      lids: { name: '柳青霜', ...lid(-18.6, -3.2, 21.6, 4.4, 9.2, 0.42, 7.6, 0.54), iris: [11.6, 12.4], crease: 2.8, close: 6.4, lash: [1.15, 0.7, 0.6, 0.6] },
      brow: { name: '柳青霜', path: [[-13.5, 19.8], [-7.5, 21.8], [-1, 24.0], [6, 26.2], [13, 27.2], [20.0, 25.8]], half: 2.5, soft: 0.15 },
      nose: { name: '柳青霜', h: 0.96, wide: 0.92, wing: 0.3, bridge: 0.98, up: 0.0012 }, lips: { name: '柳青霜', w: 1.10, up: 0.82, lo: 0.98, curve: 0.2, bow: 0.6 }, paint: { blush: 0.24, plane: 0.95, lip: 0.70, lipC: '#c9705c', shadow: 0.10, contour: 0.14, nose: 0.9 } },
    colors: { skin: '#eec49e', hair: '#2a2422', hairTip: '#4a3830', iris: '#4f7a70', a_main: '#f3f2ea', a_teal: '#33616e', a_navy: '#22404c', hairband: '#d4552c', gold: '#d8602f' },
    hair: ['齊耳短髮', 'p_liu:hair', []], outfit: ['青黛短披', 'p_liu:outfit', ['a_teal', 'a_main', 'a_navy', 'hairband', 'gold']], stance: 'p_liu_idle', gesture: 'p_liu_nick', clips: { sword_guard: 'p_liu_guard', walk: 'p_liu_walk', talk: 'p_liu_talk' }, weapon: { id: 'qingdaijian', tier: 0 } },
  /* 韓厲：掃了六年地、沒有人記得名字的外門弟子。削瘦高顴、左眼比右眼小一點；短髮散亂，舊藍衣染成黑紅 */
  hanli: { name: '韓厲', age: 28, base: 'mAdult', H: 1.77, build: { sh: 0.90, ch: 0.90, wa: 0.90, hp: 0.93, dp: 0.90, lm: 0.89, arm: 1.09, nk: 0.93, head: 0.97 },
    face: { shape: { apple: 0, inner: 4.4, zygoma: 5.4, socket: 6.4, hollow: 5.0, brow: 4.4, nasion: 4.6, chin: 3.0, chinW: 7, groove: 2.6, jaw: 2.0 }, long: 1.085, chin: 0.94, jaw: 0.930, cheek: 1.000, temple: 0.950, edge: -0.002, gap: -0.0008, eyeK: 0.98, low: 1.6, ear: 1.08, odd: 0.26, bib: 0.045,
      lids: { name: '韓厲', ...lid(-19.0, -1.2, 22.6, 1.2, 8.8, 0.40, 9.6, 0.60), iris: [9.8, 10.6], crease: 3.4, close: 5.6, lash: [1.2, 0.5, 1.1, 0.3] },
      brow: { name: '韓厲', path: [[-17.0, 19.4], [-9, 21.0], [0, 24.4], [9, 27.6], [17, 28.0], [25.5, 24.6]], half: 1.45, soft: 0.3, notch: [0.60, 0.040] },
      nose: { name: '韓厲', h: 1.08, wide: 0.88, wing: 0.7, bridge: 1.14 }, lips: { name: '韓厲', w: 1.06, up: 0.66, lo: 0.80, curve: -0.6, bow: 0.4 }, mark: 'k_tired', beard: 'h_shadow', age: 'a_light', paint: { blush: 0, plane: 1.35, contour: 0.42, cheek: 0.80, lip: 0.50, lipC: '#a8756a', nose: 1.0, stubble: 0.55, bag: 1.1, shadow: 0.20 } },
    colors: { skin: '#ecd2bd', hair: '#1d1a1d', hairTip: '#3c2a2c', iris: '#8a7a4a', a_main: '#cfc4b0', a_navy: '#54718f', a_teal: '#4a141c', hairband: '#7a1c26', gold: '#77706c' },
    hair: ['割短的亂髮', 'p_hanli:hair', ['hairband']], outfit: ['染紅的舊藍衣', 'p_hanli:outfit', ['a_navy', 'a_teal', 'a_main', 'hairband', 'gold']], stance: 'p_hanli_idle', gesture: 'p_hanli_plaque', clips: { guard: 'p_hanli_guard', palm: 'p_hanli_guard', walk: 'p_hanli_walk', run: 'p_hanli_run', talk: 'p_hanli_talk' }, weapon: null },
  /* 血煞真人：壇主。端正、慈和、讓人想喊一聲師父；湊近了才看見鬢角的血紋，和比他慢半拍的影子 */
  xuesha: { name: '血煞真人', age: 50, base: 'mAdult', H: 1.92, lag: 0.40, build: { leg: 0.014, sh: 1.13, ch: 1.10, wa: 1.06, hp: 1.04, dp: 1.06, lm: 1.05, arm: 1.03, nk: 1.04, head: 1.0 },
    face: { shape: { apple: 2.0, inner: 3.6, zygoma: 2.4, socket: 4.2, hollow: 1.0, brow: 3.0, nasion: 4.2, chin: 3.6, chinW: 13, groove: 2.6, jaw: 1.6, naso: 1.0 }, long: 1.055, chin: 1.34, jaw: 1.075, cheek: 1.000, temple: 1.035, edge: -0.002, gap: 0.0010, eyeK: 0.98, low: -1.2, ear: 1.16, hair: { up: 0.0060, peak: 0.4 },
      lids: { name: '血煞', ...lid(-18.8, -1.4, 23.0, -4.4, 7.4, 0.42, 6.2, 0.50), iris: [11.4, 12.0], crease: 4.4, close: 5.4, lash: [1.2, 0.5, 0.6, 0.4] },
      brow: { name: '血煞', path: [[-17.0, 24.0], [-8.5, 26.8], [1, 28.0], [12, 26.8], [22, 22.8], [32, 16.4]], half: 1.80, soft: 0.6 },
      nose: { name: '血煞', h: 1.08, wide: 1.06, wing: 0.7, bridge: 1.04 }, lips: { name: '血煞', w: 1.14, up: 0.84, lo: 1.12, curve: 2.6, bow: 0.7 }, vein: 1, age: 'a_mid', paint: { blush: 0.02, plane: 1.05, contour: 0.20, cheek: 0.30, lip: 0.66, lipC: '#a8524e', fold: 0.55, bag: 1.2, wrinkle: 1.5, nose: 0.9 } },
    colors: { skin: '#f0dcc8', hair: '#6a6c74', hairTip: '#9a9ca4', brow: '#4c4c54', iris: '#7a2c2c', a_main: '#e9dcc0', a_teal: '#6a1622', a_navy: '#1d1719', hairband: '#6a1622', gold: '#b08a55', silver: '#e6d8bc' },
    hair: ['鐵灰長髮', 'p_xuesha:hair', ['silver', 'hairband']], outfit: ['帷幕大袖', 'p_xuesha:outfit', ['a_teal', 'a_navy', 'a_main', 'gold']], stance: 'p_xuesha_idle', gesture: 'p_xuesha_greet', clips: { guard: 'p_xuesha_guard', palm: 'p_xuesha_guard', walk: 'p_xuesha_walk', talk: 'p_xuesha_talk' }, weapon: null },
  /* 畫皮使：成人，看不出男女。沒有五官的白面，髮是一筆墨；身子薄得像紙 */
  huapi: { name: '畫皮使', age: 30, base: 'fAdult', H: 1.74, noBlink: true, build: { leg: 0.020, sh: 1.05, ch: 0.84, wa: 1.02, hp: 0.92, dp: 0.60, lm: 0.86, arm: 1.05, nk: 0.86, head: 0.97 },
    face: { shape: { apple: 0, inner: 0.4, zygoma: 0.6, socket: 0.4, hollow: 0, brow: 0.2, nasion: 0.2, chin: 1.2, chinW: 9, groove: 0, jaw: 0 }, long: 1.060, chin: 1.06, jaw: 0.980, cheek: 0.985, temple: 0.985, edge: 0.004, gap: 0, low: 0, ear: 0.9,
      lids: { name: '畫皮', ...lid(-18.0, -1.0, 22.0, -1.0, 6.0, 0.5, 4.0, 0.5), iris: [10, 10.6], crease: 3, close: 4, lash: [0.5, 0.2, 0.2, 0.2] }, brow: { name: '畫皮', path: [[-16, 24], [-8, 25], [0, 26], [10, 25], [20, 23], [29, 20]], half: 0.4, soft: 0.9 },
      nose: { name: '畫皮', h: 0.30, wide: 0.70, wing: 0, bridge: 0.70 }, lips: { name: '畫皮', w: 0.90, up: 0.50, lo: 0.50, curve: 0, bow: 0.2 }, paint: { blush: 0, plane: 0, lip: 0, shadow: 0 } },
    colors: { skin: '#f6f2ec', hair: '#17151a', hairTip: '#2c2930', iris: '#2a262c', a_main: '#fbf9f4', a_teal: '#8b8a92', a_navy: '#232027', hairband: '#b4303e', gold: '#b4303e' },
    hair: ['一筆墨', 'p_huapi:hair', []], outfit: ['宣紙衣', 'p_huapi:outfit', ['a_main', 'a_navy', 'a_teal', 'hairband']], stance: 'p_huapi_idle', gesture: 'p_huapi_peel', clips: { guard: 'p_huapi_guard', palm: 'p_huapi_guard', walk: 'p_huapi_walk', talk: 'p_huapi_talk' }, weapon: null },
  /* 陸星河：青雲御劍宗首徒。左右一模一樣的臉、淺金的瞳；一條筆直的夜藍，星圖藏在袍子裡面 */
  lu: { name: '陸星河', age: 22, base: 'mYouth', H: 1.82, build: { leg: 0.018, sh: 1.0, ch: 0.96, wa: 0.94, hp: 0.94, dp: 0.95, lm: 0.95, nk: 0.94, head: 0.975 },
    face: { shape: { apple: 0.6, inner: 2.6, socket: 3.4, zygoma: 1.6, brow: 2.2, nasion: 2.8, hollow: 0.4, chin: 2.8, chinW: 9, groove: 1.8, jaw: 0.6 }, long: 1.050, chin: 1.06, jaw: 0.965, cheek: 0.980, temple: 0.990, edge: 0.003, gap: 0.0006, low: 0,
      lids: { name: '陸星河', ...lid(-19.0, -1.6, 22.6, 0.6, 9.4, 0.50, 8.6, 0.50), iris: [12.2, 13.2], crease: 3.4, close: 6.6, lash: [1.0, 0.5, 0.6, 0.5] },
      brow: { name: '陸星河', path: [[-16.0, 23.4], [-8, 24.6], [1, 25.4], [11, 25.6], [20, 25.0], [28, 23.4]], half: 1.45, soft: 0.2 },
      nose: { name: '陸星河', h: 1.02, wide: 0.84, wing: 0.1, bridge: 1.10 }, lips: { name: '陸星河', w: 0.92, up: 0.84, lo: 0.96, curve: 0.4, bow: 0.7 }, paint: { blush: 0.03, plane: 0.9, contour: 0.06, lip: 0.56, lipC: '#b9706c', shadow: 0.24 } },
    colors: { skin: '#f8e6da', hair: '#18213f', hairTip: '#34497f', brow: '#1f2844', iris: '#dcbb62', a_navy: '#2c3d7c', a_main: '#eef1f6', a_teal: '#1f2c60', hairband: '#eef1f6', gold: '#c3cddd' },
    hair: ['墨藍半束', 'p_lu:hair', ['hairband']], outfit: ['夜藍直袍', 'p_lu:outfit', ['a_navy', 'a_main', 'gold']], more: { bare: ['還沒借錢的時候', 'p_lu:bare', ['a_navy', 'a_main', 'gold']] },
    stance: 'p_lu_idle', gesture: 'p_lu_star', clips: { sword_guard: 'p_lu_guard' }, weapon: { id: 'zhuixing', tier: 0 } },
  /* 洛清漪：玄水宗聖女。小臉、大而靜的眼；上寬下收像一滴水，腳下一圈水紋，髮上的水珠不落 */
  luo: { name: '洛清漪', age: 25, base: 'fAdult', H: 1.66, build: { leg: 0.012, sh: 0.97, ch: 0.96, wa: 0.96, hp: 0.96, dp: 0.96, lm: 0.95, nk: 0.92, head: 0.965 },
    face: { shape: { apple: 1.8, inner: 1.6, zygoma: 0.6, socket: 2.2, hollow: 0, brow: 0.8, nasion: 1.4, chin: 2.6, chinW: 7, groove: 1.6 }, long: 0.990, chin: 0.98, jaw: 0.965, cheek: 1.000, temple: 1.000, edge: 0.004, gap: 0.0014, eyeK: 1.04, low: -1.0,
      lids: { name: '洛清漪', ...lid(-19.2, -3.0, 22.4, -1.0, 12.0, 0.50, 9.4, 0.50), iris: [14.0, 15.4], crease: 3.6, close: 7.8, lash: [1.35, 0.5, 0.9, 0.8] },
      brow: { name: '洛清漪', path: [[-14.5, 26.6], [-7, 28.0], [1, 28.8], [10, 28.4], [18, 26.6], [25, 23.8]], half: 1.10, soft: 0.8 },
      nose: { name: '洛清漪', h: 0.88, wide: 0.82, wing: 0.1, bridge: 0.94, up: 0.0010 }, lips: { name: '洛清漪', w: 0.80, up: 0.98, lo: 1.10, curve: 0.8, bow: 1.1 }, paint: { blush: 0.18, plane: 0.5, lip: 0.72, lipC: '#cf7f90', shadow: 0.22 } },
    colors: { skin: '#f6e8e6', hair: '#142a32', hairTip: '#2f6a74', brow: '#2a4148', iris: '#4c9aa8', a_teal: '#5fa9ad', a_main: '#e9e9f2', a_navy: '#a99bcd', hairband: '#a99bcd', gold: '#cfd9e4', jade: '#8fd0d6' },
    hair: ['水珠長髮', 'p_luo:hair', []], outfit: ['水滴衣', 'p_luo:outfit', ['a_teal', 'a_main', 'a_navy', 'gold']], stance: 'p_luo_idle', gesture: 'p_luo_peek', clips: { palm: 'p_luo_palm', guard: 'p_luo_guard' }, weapon: null },
  /* 葉驚鴻：青嵐劍閣少主，每天掃三百級石階。細長臉、認真的圓眼、單眼皮；掃帚橫揹，劍插在柄裡 */
  ye: { name: '葉驚鴻', age: 24, base: 'mYouth', H: 1.80, build: { leg: 0.016, sh: 1.0, ch: 0.95, wa: 0.93, hp: 0.95, dp: 0.94, lm: 0.97, arm: 1.02, nk: 0.93, head: 0.97 },
    face: { shape: { apple: 0.2, inner: 3.0, socket: 3.0, zygoma: 2.6, brow: 1.8, nasion: 2.2, hollow: 2.2, chin: 3.2, chinW: 9, groove: 2.0, jaw: 0.4 }, long: 1.130, chin: 1.02, jaw: 0.910, cheek: 0.935, temple: 0.965, edge: 0, gap: -0.0004, low: 0.4, ear: 1.10,
      lids: { name: '葉驚鴻', ...lid(-16.4, -1.4, 18.6, -0.6, 10.6, 0.50, 9.6, 0.50, 0.42), iris: [11.4, 12.2], crease: 0.6, close: 6.8, lash: [0.95, 0.1, 0.5, 0.3] },
      brow: { name: '葉驚鴻', path: [[-15.5, 21.6], [-8.5, 24.4], [0, 26.4], [9, 27.4], [17.5, 26.8], [25, 24.6]], half: 2.05, soft: 0.25 },
      nose: { name: '葉驚鴻', h: 1.10, wide: 0.92, wing: 0.3, bridge: 1.06 }, lips: { name: '葉驚鴻', w: 0.98, up: 0.78, lo: 0.90, curve: -0.2, bow: 0.6 }, paint: { blush: 0.10, plane: 1.0, contour: 0.20, lip: 0.46, lipC: '#b87a66', shadow: 0.26, nose: 0.2 } },
    colors: { skin: '#f0d3b8', hair: '#1f1b18', hairTip: '#3d342c', iris: '#5b6a3c', a_teal: '#6f9660', a_main: '#dcdcd2', a_navy: '#3f5a40', hairband: '#d3ac58', gold: '#c9a660' },
    hair: ['布巾髻', 'p_ye:hair', ['hairband']], outfit: ['掃階的短衫', 'p_ye:outfit', ['a_teal', 'a_main', 'a_navy', 'hairband', 'gold']], stance: 'p_ye_idle', gesture: 'p_ye_leaf', clips: { sword_guard: 'p_ye_guard' }, weapon: { id: 'saoye', tier: 0 } },
};
{ const { zhou } = PEOPLE; PEOPLE.zhoux = { ...zhou, hair: ['墨方巾', 'p_zhou:fhair', zhou.hair[2]], outfit: ['鴿灰長衫', 'p_zhou:fake', zhou.outfit[2]], stance: 'p_zhoux_idle', gesture: 'p_zhoux_turn', clips: { walk: 'p_zhoux_walk' }, noBlink: true }; }

/** 人物自己的部位檔（用到才載入；wardrobe.js 併進 LOAD） */
export const PEOPLE_LOAD = {
  p_fang: () => import('../people/fang.js'),
  p_lin: () => import('../people/lin.js'),
  p_su: () => import('../people/su.js'),
  p_bai: () => import('../people/bai.js'),
  p_awu: () => import('../people/awu.js'),
  p_bond: () => import('../people/bond.js'),
  p_bondf: () => import('../people/bondf.js'),
  p_lian: () => import('../people/lian.js'),
  p_baiyi: () => import('../people/baiyi.js'),
  p_xuanshuang: () => import('../people/xuanshuang.js'),
  p_chiyang: () => import('../people/chiyang.js'),
  p_xuansong: () => import('../people/xuansong.js'),
  p_yun: () => import('../people/yun.js'),
  p_mu: () => import('../people/mu.js'),
  p_zhao: () => import('../people/zhao.js'),
  p_zhou: () => import('../people/zhou.js'),
  p_mo: () => import('../people/mo.js'),
  p_yunlan: () => import('../people/yunlan.js'),
  p_lu: () => import('../people/lu.js'),
  p_luo: () => import('../people/luo.js'),
  p_ye: () => import('../people/ye.js'),
  p_liu: () => import('../people/liu.js'),
  p_hanli: () => import('../people/hanli.js'),
  p_xuesha: () => import('../people/xuesha.js'),
  p_huapi: () => import('../people/huapi.js'),
};

/** 人物 → 完整的體格定義。D：底子體格的定義 */
export function personDef(id, P, D) {
  const own = (k, v, all) => (Array.isArray(v) ? { [`${id}_${k}`]: { name: v[0], parts: [v[1]].flat(), slots: v[2] || [] } } : { [v]: all[v] }), hair = Object.assign(own('hair', P.hair, D.hairs), ...Object.entries(P.moreHair || {}).map(([k, v]) => own(k, v))), outfit = Object.assign(own('outfit', P.outfit, D.outfits), ...Object.entries(P.more || {}).map(([k, v]) => own(k, v))), first = (o) => Object.keys(o)[0], spare = (o, all) => { for (const k of Object.getOwnPropertyNames(all)) if (!Object.hasOwn(o, k)) Object.defineProperty(o, k, { value: all[k] }); return o; }; // spare：底子體格的髮型衣裳也認得（比對臉、換裝用），但不列出來
  let B = applyBuild(D, P.build || {}); if (P.H) B = applyBuild(D, { ...P.build, s: (P.build?.s || 1) * (P.H - (D.H - D.joints.head[1])) / (B.H - (D.H - D.joints.head[1])) }); // 頭不隨身高縮放
  return { ...B, id: 'p_' + id, name: P.name, person: id, age: P.age, noBlink: P.noBlink, lag: P.lag, lefty: P.lefty, sliders: [], hairs: spare(hair, D.hairs), outfits: spare(outfit, D.outfits), parts: [...D.parts, ...(P.props || [])], clips: { ...D.clips, ...(P.stance && { idle: P.stance }), ...P.clips, ...FEAR[id] }, colors: { ...D.colors, ...P.colors }, look: { outfit: first(outfit), hair: first(hair), colors: {}, body: {}, face: { eye: 'apricot', pts: {} } }, face: () => D.face({ type: P.face }) };
}
