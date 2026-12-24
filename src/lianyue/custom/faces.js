// 五官預設。pts 為 HANDLES 的位移（公釐）；size 眼睛縮放、tilt 眼尾上揚角度(度)、iris 虹膜縮放 [寬,高]
// pts.fx（不是拉點）：[高光大小增減, 水光 0..1, 眼周紅暈與臥蠶 0..1]
export const EYES = {
  /** 圓潤明亮、內外眼角等高（原始眼型） */
  apricot: { name: '杏眼' },
  /** 細長上挑、眼頭微勾、眼尾飛揚，瞳仁被上瞼遮去一截 */
  phoenix: { name: '丹鳳眼', size: 0, tilt: 6, iris: [0.835, 0.835], pts: { lidUp: [-3, -2.6, 0], lidTail: [0.8, -1.0, 0], lidLo: [2, 2.4, 0], eyeOut: [3.6, 2.4, 0], eyeIn: [-1.6, -1.2, 0], crease: [-2, -1.8, 0], lashTip: [2.6, 3.2, 0], browIn: [0, 0.4, 0], browMid: [1, 0.8, 0], browOut: [1, 2.6, 0], fx: [-0.12, 0, 0] } },
  /** 眼尾長而微垂再翹、下瞼帶臥蠶笑意、水光瀲灩、眼周暈紅 */
  peach: { name: '桃花眼', size: 0.02, tilt: -4, iris: [1, 1], pts: { lidUp: [-1, 1, 0], lidTail: [1, -2, 0], lidLo: [2.5, 1.4, 0], eyeOut: [2.2, -2.2, 0], eyeIn: [-1.8, -1.4, 0], crease: [2, 0.8, 0], lashTip: [1.4, 3.4, 0], browIn: [0, 0.8, 0], browMid: [0, 0.4, 0], browOut: [0, -1.6, 0], fx: [0.05, 1, 1] } },
  /** 又大又圓、眼尾低垂、大瞳仁與大高光 */
  deer: { name: '鹿眼', size: 0.07, tilt: -5, iris: [1.13, 1.13], pts: { lidUp: [0, 2.2, 0], lidTail: [0, 1.0, 0], lidLo: [0, -1.6, 0], eyeOut: [-2.6, -0.8, 0], eyeIn: [1.0, 0.4, 0], crease: [0, -0.8, 0], lashTip: [-1.5, -2.6, 0], browIn: [0, 2.4, 0], browMid: [-1, 1.6, 0], browOut: [-1, -1.0, 0], fx: [0.22, 0.4, 0.15] } },
  /** 修長平和、上下瞼皆是柔弧、小瞳仁與平眉：清冷沉靜 */
  willow: { name: '柳葉眼', size: -0.12, tilt: 1.5, iris: [0.77, 0.77], pts: { lidUp: [-2, -1.0, 0], lidTail: [0.5, -1.8, 0], lidLo: [0.5, 2.4, 0], eyeOut: [4.6, -1.0, 0], eyeIn: [-2.8, -1.4, 0], crease: [-1, -1.8, 0], lashTip: [2.2, -1.4, 0], browIn: [-0.5, -1.4, 0], browMid: [0, -3.0, 0], browOut: [0.5, -2.0, 0], fx: [-0.3, 0, 0] } },
};
/** 臉型預設（只動 tab:'face' 的拉點） */
export const FACES = {
  oval: { name: '鵝蛋臉', pts: {} },
  seed: { name: '瓜子臉', pts: { cheek: [-1.2, 1, 0], jaw: [-4.2, 1, 0], chin: [0, -4.2, 0.5], temple: [0.6, 0, 0] } },
  round: { name: '圓潤臉', pts: { cheek: [2.4, -3, 1], jaw: [4.6, -2, 0.5], chin: [0, 4.4, -0.5], temple: [0.4, 0, 0] } },
  cool: { name: '清冷臉', pts: { cheek: [-3.2, 3, -1], jaw: [2.0, 1.5, 0], chin: [0, -2.2, 1.4], temple: [-0.8, 0, 0] } },
};
/** 嘴型預設（只動 tab:'mouth' 的拉點） */
export const MOUTHS = {
  cherry: { name: '櫻唇', pts: {} },
  smile: { name: '含笑', pts: { mouthC: [1.6, 2.4, 0], lipUp: [0, -0.3, 0], lipLo: [0, -0.3, 0] } },
  full: { name: '豐唇', pts: { mouthC: [-0.6, -0.2, 0], lipUp: [0, 1.4, 0.6], lipLo: [0, -1.8, 0.8] } },
  thin: { name: '薄唇', pts: { mouthC: [1.4, -0.6, 0], lipUp: [0, -1.2, -0.3], lipLo: [0, 1.5, -0.4] } },
};
