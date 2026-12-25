// 有名有姓的人物（道侶與重要人物）：一人一筆資料，疊在體格（male.js／female.js）上。做法與欄位說明見 docs/modules/figures-form.md「人物表」。
//   用法：createAvatar({ look: { form: 'p_fang' }, weapon: PEOPLE.fang.weapon })；不會出現在創角清單（FORMS 裡不可列舉）。
//   欄位：name、age（一律 20 以上）、base 底子體格、H 目標身高（公尺，省略＝身型算出多少就多少）、build 身型倍率（同 builds.js 的一列）、
//         face 臉型（同 face_presets.js 的一列；lids／brow／nose／lips 可以寫代號，也可以直接寫一組自己的數值；mark、beard、age 寫代號）、
//         colors 色槽、hair／outfit 自己的零件 [名稱, 部位, 色槽]（或寫現成代號）、props 隨身物的部位、stance 站姿、gesture 小動作、clips 其他要換的動作、weapon 兵器。
import { applyBuild } from './builds.js';
import { lid } from './features.js';
import { SQUARE } from './face_presets.js';

export const PEOPLE = {
  /* 方遠：老實寬厚。方臉平顴、垂尾溫眼、又濃又直的眉、左眉尾斷一截；倒梯形的身板背著門板寬的重劍「石頭」 */
  fang: { name: '方遠', age: 27, base: 'mAdult', H: 1.86, build: { sh: 1.17, ch: 1.13, wa: 1.03, hp: 1.0, dp: 1.09, lm: 1.13, nk: 1.12 },
    face: { shape: { apple: 1.0, inner: 3.0, socket: 4.0, zygoma: 1.8, brow: 5.0, nasion: 5.0, hollow: 0.4, chin: 3.4, chinW: 15, groove: 2.8, jaw: 2.6 }, long: 0.995, chin: 1.52, jaw: 1.22, cheek: 1.055, temple: 1.035, edge: -0.012, gap: 0.0010, eyeK: 1.08, low: -0.8, square: SQUARE, ear: 1.10,
      lids: { name: '方遠', ...lid(-18.0, 0.4, 21.6, -3.6, 10.4, 0.42, 9.6, 0.56), iris: [12.0, 12.8], crease: 4.6, close: 7.0, lash: [0.85, 0.35, 0.8, 0.5] },
      brow: { name: '方遠', path: [[-17.6, 23.0], [-9, 23.2], [1, 23.4], [12, 23.2], [21.5, 21.0], [31.0, 16.0]], half: 2.10, soft: 0.1, notch: [0.78, 0.055] },
      nose: { name: '方遠', h: 0.99, wide: 1.20, wing: 1.2, bridge: 0.96 }, lips: { name: '方遠', w: 1.14, up: 0.94, lo: 1.10, curve: 2.3, bow: 0.6 }, paint: { blush: 0.13, plane: 0.95, contour: 0.14, nose: 0.9, stubble: 0.18, lip: 0.5 } },
    colors: { skin: '#e9c3a0', hair: '#2b2624', hairTip: '#3a302b', iris: '#8f5a30', a_navy: '#2f3f66', a_teal: '#646c70', a_main: '#ddd3bd', hairband: '#b0592f', gold: '#8f8a82' },
    hair: ['粗髻散髮', 'p_fang:hair', ['hairband']], outfit: ['靛藍短打', 'p_fang:outfit', ['a_navy', 'a_teal', 'a_main', 'hairband', 'gold']] },
  /* 阿武：跑了十四年鏢。寬顴、長下巴、笑起來有紋的窄眼、鼻梁一道橫疤、青鬍影 */
  awu: { name: '阿武', age: 30, base: 'mAdult', H: 1.82, build: { sh: 1.08, ch: 1.14, wa: 1.05, dp: 1.13, lm: 1.10, arm: 1.05, nk: 1.10 },
    face: { shape: { apple: 1.2, inner: 3.6, socket: 5.0, zygoma: 5.2, brow: 6.0, nasion: 5.2, hollow: 3.0, chin: 4.2, chinW: 12, groove: 3.2, jaw: 3.2 }, long: 1.045, chin: 1.16, jaw: 1.04, cheek: 1.115, temple: 0.985, edge: -0.004, gap: 0.0002, low: 1.6, ear: 1.08,
      lids: { name: '阿武', ...lid(-18.8, -2.2, 22.8, 2.6, 7.4, 0.40, 6.4, 0.60), iris: [10.4, 11.0], crease: 2.2, close: 4.8, lash: [0.8, 0.9, 0.5, 0.3] },
      brow: { name: '阿武', path: [[-17.0, 19.4], [-8.5, 21.6], [1, 24.6], [11, 26.8], [20, 25.6], [30, 20.4]], half: 1.62, soft: 0.2, tufts: [[0.34, 2.6, 2.4], [0.55, 3.0, 3.6]] },
      nose: { name: '阿武', h: 1.05, wide: 1.06, wing: 0.9, bridge: 1.08 }, lips: { name: '阿武', w: 1.20, up: 0.72, lo: 0.92, curve: 3.6, bow: 0.5 }, mark: 'k_nosescar', beard: 'h_shadow', age: 'a_light', paint: { blush: 0.04, plane: 1.25, contour: 0.30, cheek: 0.75, lip: 0.42, nose: 1.0 } },
    colors: { skin: '#cf9b76', hair: '#231f20', hairTip: '#33292a', iris: '#6d5a2c' }, hair: 'b_low.f_swept', outfit: 'm_plain' },
  /* 青梅竹馬（男）：清爽長臉、上揚濃眉、亮眼，左邊一顆虎牙 */
  bond: { name: '青梅竹馬', age: 20, base: 'mYouth', H: 1.80, build: { s: 1, leg: 0.012, sh: 0.985, ch: 0.965, wa: 0.955, hp: 0.965, dp: 0.96, lm: 0.95, nk: 0.96 },
    face: { shape: { apple: 1.2, inner: 2.6, socket: 3.4, zygoma: 1.8, brow: 3.2, nasion: 4.8, hollow: 0.5, chin: 3.0, chinW: 9, groove: 2.4, jaw: 1.0 }, long: 1.055, chin: 1.42, jaw: 1.13, cheek: 0.985, temple: 0.975, edge: -0.003, gap: 0.0006, eyeK: 1.02, low: -1.0,
      lids: { name: '竹馬', ...lid(-17.6, -1.6, 19.8, 3.4, 11.4, 0.54, 10.8, 0.52), iris: [12.2, 13.2], crease: 3.4, close: 7.8, lash: [0.85, 0.5, 0.7, 0.8] },
      brow: { name: '竹馬', path: [[-15.5, 21.4], [-8, 23.0], [1, 25.4], [11, 28.2], [18.5, 29.2], [26.5, 27.6]], half: 1.95, soft: 0.2 },
      nose: { name: '竹馬', h: 0.90, wide: 0.98, wing: 0.3, bridge: 0.84, up: 0.0018 }, lips: { name: '竹馬', w: 1.16, up: 0.82, lo: 1.0, curve: 2.8, bow: 0.7, grin: 1.5 }, mark: 'k_fang', paint: { blush: 0.16, plane: 0.85 } },
    colors: { skin: '#f7dcc6', hair: '#3e2a22', hairTip: '#5a3c2e', iris: '#4d5a5e' }, hair: 'b_low.f_swept', outfit: 'm_plain' },
};

/** 人物自己的部位檔（用到才載入；wardrobe.js 併進 LOAD） */
export const PEOPLE_LOAD = {
  p_fang: () => import('../people/fang.js'),
};

/** 人物 → 完整的體格定義。D：底子體格的定義 */
export function personDef(id, P, D) {
  const own = (k, v, all) => (Array.isArray(v) ? { [`${id}_${k}`]: { name: v[0], parts: [v[1]].flat(), slots: v[2] || [] } } : { [v]: all[v] }), hair = own('hair', P.hair, D.hairs), outfit = own('outfit', P.outfit, D.outfits), first = (o) => Object.keys(o)[0];
  let B = applyBuild(D, P.build || {}); if (P.H) B = applyBuild(D, { ...P.build, s: (P.build?.s || 1) * (P.H - (D.H - D.joints.head[1])) / (B.H - (D.H - D.joints.head[1])) }); // 頭不隨身高縮放
  return { ...B, id: 'p_' + id, name: P.name, person: id, age: P.age, sliders: [], hairs: hair, outfits: outfit, parts: [...D.parts, ...(P.props || [])], clips: { ...D.clips, ...(P.stance && { idle: P.stance }), ...P.clips }, colors: { ...D.colors, ...P.colors }, look: { outfit: first(outfit), hair: first(hair), colors: {}, body: {}, face: { eye: 'apricot', pts: {} } }, face: () => D.face({ type: P.face }) };
}
