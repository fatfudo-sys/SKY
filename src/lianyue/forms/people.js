// 有名有姓的人物（道侶與重要人物）：一人一筆資料，疊在體格（male.js／female.js）上。做法與欄位說明見 docs/modules/figures-form.md「人物表」。
//   用法：createAvatar({ look: { form: 'p_fang' }, weapon: PEOPLE.fang.weapon })；不會出現在創角清單（FORMS 裡不可列舉）。
//   欄位：name、age（一律 20 以上）、base 底子體格、H 目標身高（公尺，省略＝身型算出多少就多少）、build 身型倍率（同 builds.js 的一列）、
//         face 臉型（同 face_presets.js 的一列；lids／brow／nose／lips 可以寫代號，也可以直接寫一組自己的數值；mark、beard、age 寫代號）、
//         colors 色槽、hair／outfit 自己的零件 [名稱, 部位, 色槽]（或寫現成代號）、props 隨身物的部位、stance 站姿、gesture 小動作、clips 其他要換的動作、weapon 兵器。
import { applyBuild } from './builds.js';
import { lid } from './features.js';
import { SQUARE } from './face_presets.js';
import '../people/clips_fang.js';
import '../people/clips_lin.js';
import '../people/clips_su.js';
import '../people/clips_bai.js';
import '../people/clips_men.js';
import '../people/clips_mei.js';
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
};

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
};

/** 人物 → 完整的體格定義。D：底子體格的定義 */
export function personDef(id, P, D) {
  const own = (k, v, all) => (Array.isArray(v) ? { [`${id}_${k}`]: { name: v[0], parts: [v[1]].flat(), slots: v[2] || [] } } : { [v]: all[v] }), hair = own('hair', P.hair, D.hairs), outfit = Object.assign(own('outfit', P.outfit, D.outfits), ...Object.entries(P.more || {}).map(([k, v]) => own(k, v))), first = (o) => Object.keys(o)[0], spare = (o, all) => { for (const k of Object.getOwnPropertyNames(all)) if (!Object.hasOwn(o, k)) Object.defineProperty(o, k, { value: all[k] }); return o; }; // spare：底子體格的髮型衣裳也認得（比對臉、換裝用），但不列出來
  let B = applyBuild(D, P.build || {}); if (P.H) B = applyBuild(D, { ...P.build, s: (P.build?.s || 1) * (P.H - (D.H - D.joints.head[1])) / (B.H - (D.H - D.joints.head[1])) }); // 頭不隨身高縮放
  return { ...B, id: 'p_' + id, name: P.name, person: id, age: P.age, lefty: P.lefty, sliders: [], hairs: spare(hair, D.hairs), outfits: spare(outfit, D.outfits), parts: [...D.parts, ...(P.props || [])], clips: { ...D.clips, ...(P.stance && { idle: P.stance }), ...P.clips, ...FEAR[id] }, colors: { ...D.colors, ...P.colors }, look: { outfit: first(outfit), hair: first(hair), colors: {}, body: {}, face: { eye: 'apricot', pts: {} } }, face: () => D.face({ type: P.face }) };
}
