// 畫質分級：建立角色前設定一次，之後建的部位、貼圖、兵器都照這一級。換級＝重建一位（51-hero-body.js 負責背景重建後替換）。
/** 每一級備三份索引：tol 近看（鏡頭 3 公尺內）、far 遠看（屬性偏差再放寬 farK 倍）、low 投影與倒影。tol/low：主網格（描邊共用，否則描邊殼會從布面穿出來）、投影與倒影網格允許的形狀誤差（公尺）；face/hand：臉與手的倍率（更嚴）；nrm：允許的法線偏差；len：軟布的邊長上限；
 *  tex：貼圖倍率；layer：布料貼圖陣列每層邊長；mask：遮罩邊長；tap：臉上瀏海影的取樣數；hz/iter：飄動物理的步數；weapon：兵器的形狀誤差；weaponLine：兵器飾件要不要描邊；skin/sh/col/uv：骨骼權重、明暗、頂點色、貼圖座標的偏差怎麼折算；turn：收合時三角形最多轉多少（餘弦）；own：各層索引各自一份（三角形不會接錯；低、中、高維持 false，少數小飾件的三角形照舊接錯，畫面才跟以前一模一樣）；sheerLine、trimLine：薄紗、金玉飾件要不要描邊 */
export const LEVELS = {
  low: { own: false, tol: .0036, far: .0050, farK: 1.6, low: .014, face: .18, hand: .36, nrm: 1.0, len: .18, skin: .05, sh: .25, col: .25, uv: .15, turn: .05, trimLine: false, sheerLine: false, tex: .5, layer: 512, mask: 256, tap: 1, hz: 60, iter: 1, weapon: .002, weaponLine: false },
  med: { own: false, tol: .0024, far: .0030, farK: 1.4, low: .012, face: .22, hand: .4, nrm: .60, len: .14, skin: .08, sh: .18, col: .16, uv: .25, turn: .05, trimLine: false, sheerLine: true, tex: .5, layer: 768, mask: 384, tap: 4, hz: 90, iter: 2, weapon: .001, weaponLine: false },
  high: { own: false, tol: .0013, far: .0018, farK: 1.4, low: .010, face: .28, hand: .45, nrm: .40, len: .10, skin: .12, sh: .12, col: .10, uv: .4, turn: .15, trimLine: true, sheerLine: true, tex: .7, layer: 896, mask: 384, tap: 5, hz: 120, iter: 2, weapon: .0005, weaponLine: true },
};
LEVELS.ultra = { ...LEVELS.high, own: true, tol: .0007, far: .0011, farK: 1.4, low: .008, face: .32, nrm: .24, len: .06, skin: .18, sh: .08, col: .06, uv: .5, turn: .25, tex: 1, layer: 1024, mask: 512, tap: 9, weapon: .0002 };
/** 桌機上手動選的極（XX.ultraBig）：幾乎不簡化，布料與遮罩貼圖更細 */
LEVELS.max = { ...LEVELS.ultra, tol: .00025, far: .0004, farK: 1.2, low: .005, face: .3, nrm: .10, len: .035, skin: .4, sh: .04, col: .03, uv: .8, turn: .4, tex: 1.25, layer: 1536, mask: 768, weapon: .0001 };
/** 極畫質時場上的精緻人物（49-fine-people.js）：跟 high 一樣細 */
LEVELS.guest = { ...LEVELS.high, own: true };
/** 目前的分級（null 為原始精細度，不簡化也不合併；給測試頁對照用） */
export const DETAIL = { ...LEVELS.high, name: 'high', on: true };
export function setDetail(name) { if (name === null) DETAIL.on = false; else Object.assign(DETAIL, LEVELS[name] || LEVELS.high, { name, on: true }); return DETAIL; }
/** 貼得很近的兩層布：簡化得太兇會互相穿出，這些部位的容許誤差要更小（倍率） */
export const FINE = { hmoon_hair: .4, hmoon_inner: .4, veil_skin: .4, veiltop_bodice: .5, arms_lining: .25, arms_cloth: .3, torso_belt: .4, torso_yoke: .5, torso_cape: .5, skirt_front: .25, skirt_under: .3 };
