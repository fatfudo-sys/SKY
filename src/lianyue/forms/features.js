// 五官零件表：眼、眉、鼻、嘴、鬍、記號、年紀線、膚色。男女老少共用，每筆寫明 who（誰能用；'f' 女、'm' 男、'e' 長者、'c' 幼年），創角介面照表列出。
//   look.face = { type: 'f_seed', lids: 'e_fox', brow: 'b_arch', nose: 'n_slim', lips: 'l_smile' }；沒寫的用臉型自己配的那一組。
//   代號一經發布不再改名。眼、眉以公釐計，原點是瞳孔中心，+x 朝眼尾；鼻、嘴是對底稿的倍率。
/** 眼裂：內外眼角 (XI, CI)(XO, CO)，上緣最高 H 在比例 p 處，下緣最低 D 在 q 處，e 越小兩端越圓 */
export const lid = (XI, CI, XO, CO, H, p, D, q, e = 0.46) => {
  const S = [0, 0.02, 0.07, 0.15, 0.28, 0.45, 0.62, 0.77, 0.88, 0.95, 1], arc = (s, k, c) => { const t = s ** (Math.log(0.5) / Math.log(k)); return Math.max(0, 1 - Math.abs(2 * t - 1) ** 2.2) ** c; }, row = (k, h, c) => S.map((s) => [XI + (XO - XI) * s, CI + (CO - CI) * s + h * arc(s, k, c)]);
  return { XI, XO, CI, CO, up: row(p, H, e), lo: row(q, -D, 0.52) };
};
const ALL = ['f', 'm', 'e'], KID = [...ALL, 'c'];
/** 眼：iris 虹膜半徑、crease 雙眼皮高、close 闔眼深、lash 睫毛倍率（粗、尾翹、下睫、捲翹） */
export const LIDS = {
  e_almond: { name: '杏眼', who: ALL, ...lid(-18.4, -1.8, 21.0, 3.0, 9.8, 0.53, 11.6, 0.52), iris: [11.8, 12.9], crease: 4.2, close: 8.0, lash: [1, 1, 1, 1] },
  e_phoenix: { name: '丹鳳眼', who: ALL, ...lid(-19.6, -2.8, 23.0, 5.6, 7.6, 0.56, 8.8, 0.46), iris: [10.8, 11.6], crease: 2.4, close: 6.0, lash: [0.95, 1.45, 0.5, 0.75] },
  e_fox: { name: '狐形長眼', who: ALL, ...lid(-19.8, -3.6, 23.2, 5.4, 8.5, 0.62, 9.8, 0.42), iris: [11.2, 12.0], crease: 3.4, close: 6.8, lash: [1.18, 1.7, 0.9, 1] },
  e_droop: { name: '垂尾溫眼', who: ALL, ...lid(-18.0, -0.6, 21.0, -1.0, 9.2, 0.46, 9.8, 0.58), iris: [11.5, 12.4], crease: 4.8, close: 7.0, lash: [0.88, 0.45, 1, 0.8] },
  e_round: { name: '圓亮眼', who: ALL, ...lid(-17.4, -1.8, 19.4, 1.8, 11.2, 0.50, 11.8, 0.52, 0.44), iris: [12.5, 13.6], crease: 3.8, close: 8.6, lash: [0.92, 0.6, 1.1, 1.1] },
  e_deer: { name: '鹿眼', who: ['f'], ...lid(-18.2, -1.2, 20.0, -0.4, 11.0, 0.46, 12.0, 0.55, 0.44), iris: [13.0, 14.1], crease: 3.2, close: 8.8, lash: [0.95, 0.5, 1.2, 1.2] },
  e_single: { name: '細長單瞼', who: ALL, ...lid(-19.2, -1.8, 22.4, 3.2, 6.9, 0.52, 8.6, 0.48), iris: [10.6, 11.4], crease: 1.5, close: 5.2, lash: [0.8, 0.8, 0.4, 0.35] },
  e_cold: { name: '下三白冷眼', who: ALL, ...lid(-19.4, -2.2, 22.2, 3.2, 6.8, 0.58, 10.8, 0.50), iris: [10.2, 10.8], crease: 3.0, close: 6.2, lash: [1, 1.15, 0.6, 0.6] },
  e_grape: { name: '葡萄圓眼', who: ['c'], ...lid(-17.8, -1.8, 19.4, 1.2, 12.0, 0.49, 12.4, 0.52, 0.42), iris: [12.8, 13.9], crease: 3.4, close: 8.8, lash: [1, 0.6, 1, 1] },
  e_fawn: { name: '小鹿眼', who: ['c'], ...lid(-18.0, -0.8, 20.6, -1.6, 10.8, 0.45, 12.0, 0.56, 0.44), iris: [12.5, 13.5], crease: 4.2, close: 8.4, lash: [1.05, 0.9, 1.2, 1] },
  e_smile: { name: '瞇笑眼', who: ALL, ...lid(-18.2, -2.4, 20.6, 0.8, 8.6, 0.50, 6.6, 0.52), iris: [11.0, 11.8], crease: 3.6, close: 4.8, lash: [0.95, 0.8, 0.7, 0.9] },
};
/** 眉：path 由眉頭到眉尾，half 半寬（女性底稿；男性自動加粗），soft 1＝眉頭淡入、整條細長。notch 缺口 [位置, 寬]；tufts 往上竄的眉鋒 [位置, 長, 往外傾]；hang 眉尾垂下的長毫 [長, 往外]…（公釐） */
export const BROWS = {
  b_sword: { name: '劍眉', who: KID, path: [[-17.5, 20.9], [-8.5, 22.3], [1, 24.2], [12, 26.2], [21, 26.6], [31, 23.6]], half: 1.5, soft: 0.5 },
  b_straight: { name: '平直細眉', who: KID, path: [[-17.5, 21.2], [-9, 21.9], [1, 22.6], [11, 23.2], [20.5, 22.6], [30, 19.6]], half: 1.05, soft: 0.8 },
  b_flying: { name: '斜飛眉', who: ALL, path: [[-17.5, 20.4], [-9, 22.0], [0, 24.4], [11, 27.4], [21, 29.2], [31.5, 27.6]], half: 1.25, soft: 0.8 },
  b_arch: { name: '高挑細眉', who: ALL, path: [[-17.5, 21.0], [-9.5, 23.4], [0, 26.2], [10, 28.4], [18.5, 27.6], [29.5, 21.6]], half: 0.92, soft: 1 },
  b_willow: { name: '柳葉彎眉', who: ['f'], path: [[-17.5, 20.8], [-9, 23.4], [0, 25.4], [10, 26.0], [19.5, 24.2], [29.5, 19.0]], half: 1.0, soft: 1 },
  b_worry: { name: '淡八字眉', who: KID, path: [[-17.0, 25.0], [-8.5, 25.8], [0, 25.6], [9, 24.0], [17.5, 21.2], [26, 17.2]], half: 0.95, soft: 1 },
  b_short: { name: '短眉', who: KID, path: [[-14.5, 22.4], [-7.5, 24.2], [0, 25.4], [8, 25.6], [14.5, 24.6], [21.5, 21.8]], half: 1.35, soft: 0.8 },
  b_heavy: { name: '濃直眉', who: ALL, path: [[-18.5, 20.6], [-9, 21.4], [1, 22.4], [12, 23.4], [21.5, 23.2], [31.5, 20.2]], half: 1.95, soft: 0.2 },
  b_cut: { name: '斷尾眉', who: ALL, path: [[-17.5, 20.6], [-8.5, 22.0], [1, 24.0], [12, 26.0], [21, 26.4], [31.5, 23.6]], half: 1.55, soft: 0.4, notch: [0.70, 0.036] },
  b_long: { name: '垂長白眉', who: ['e'], path: [[-17.0, 22.8], [-8.5, 24.8], [0, 25.8], [10, 25.2], [20, 21.6], [30, 15.6]], half: 1.7, soft: 0.6, hang: [[24, 5.5], [17, 8], [12, 3]] },
  b_flame: { name: '火焰粗眉', who: ['m', 'e'], path: [[-18.5, 19.2], [-9, 21.0], [1, 23.6], [12, 26.4], [21.5, 27.8], [31, 26.6]], half: 1.9, soft: 0, tufts: [[0.30, 4.0, 3.2], [0.50, 5.2, 4.2], [0.69, 6.0, 5.4], [0.86, 5.2, 6.6]] },
};
/** 鼻：h 高、wide 寬、wing 鼻翼（公釐）、bridge 鼻梁高、up 鼻尖上翹（公尺） */
export const NOSES = {
  n_straight: { name: '挺直', who: KID, h: 1, wide: 1, wing: 0.25, bridge: 1 },
  n_slim: { name: '秀窄', who: ALL, h: 0.98, wide: 0.86, wing: 0.15, bridge: 1.08 },
  n_broad: { name: '寬厚', who: ['m', 'e'], h: 1, wide: 1.32, wing: 1.8, bridge: 1 },
  n_hook: { name: '鷹鉤', who: ['m', 'e'], h: 1.06, wide: 0.95, wing: 0.9, bridge: 1.22 },
  n_up: { name: '微翹', who: KID, h: 0.86, wide: 1.0, wing: 0.25, bridge: 0.72, up: 0.0022 },
  n_lion: { name: '獅鼻', who: ['m', 'e'], h: 0.95, wide: 1.5, wing: 2.4, bridge: 0.9 },
};
/** 嘴：w 寬、up／lo 上下唇厚、curve 嘴角上揚（公釐）、bow 唇峰 */
export const LIPS = {
  l_thin: { name: '薄直', who: ALL, w: 1.04, up: 0.74, lo: 0.78, curve: 0.5, bow: 0.5 },
  l_smile: { name: '微笑', who: KID, w: 1.10, up: 0.92, lo: 1.0, curve: 3.2, bow: 0.8 },
  l_full: { name: '飽滿', who: ALL, w: 1.0, up: 1.28, lo: 1.34, curve: 1.6, bow: 1.2 },
  l_down: { name: '下壓', who: ALL, w: 1.0, up: 0.95, lo: 0.98, curve: -0.5, bow: 0.8 },
  l_wide: { name: '寬口', who: ALL, w: 1.22, up: 0.98, lo: 1.08, curve: 1.8, bow: 0.7 },
  l_small: { name: '小口', who: KID, w: 0.92, up: 1.08, lo: 1.10, curve: 2.0, bow: 1.1 },
  l_gap: { name: '缺牙笑', who: ['c'], w: 1.12, up: 0.95, lo: 1.0, curve: 3.6, bow: 0.8, grin: 4.4 },
};
/** 鬍：paint 鬍青濃度；其餘的形狀在 parts/beard_kit.js。只給成年男性與男長者 */
export const BEARDS = {
  h_none: { name: '無', who: ['m', 'e'], paint: 0 }, h_shadow: { name: '青鬍影', who: ['m', 'e'], paint: 0.72 }, h_tash: { name: '八字鬍', who: ['m', 'e'], paint: 0.35 }, h_short: { name: '短髯', who: ['m', 'e'], paint: 1.1 },
  h_goat: { name: '山羊鬚', who: ['m', 'e'], paint: 0.3 }, h_long: { name: '長鬚', who: ['m', 'e'], paint: 0.4 }, h_flame: { name: '火焰短鬚', who: ['m', 'e'], paint: 1.1 },
};
/** 記號：畫法在 head_kit.js。可以疊兩三樣，用 + 連起來：mark: 'k_tear+k_dimple' */
export const MARKS = {
  k_tear: { name: '淚痣', who: KID }, k_lipmole: { name: '唇邊痣', who: ALL }, k_dimple: { name: '酒窩', who: KID }, k_freckle: { name: '雀斑', who: KID }, k_sun: { name: '曬斑', who: KID }, k_browscar: { name: '斷眉疤', who: ALL },
  k_nosescar: { name: '鼻梁橫疤', who: ALL }, k_cheekscar: { name: '頰上舊疤', who: ALL }, k_wavescar: { name: '水紋疤', who: ALL }, k_huadian: { name: '眉心花鈿', who: ALL }, k_tired: { name: '眼下淡青', who: ALL }, k_fang: { name: '虎牙', who: KID }, k_xuewen: { name: '鬢角血紋', who: [] },
};
/** 年紀線四級；at：哪些階段能用（青年一律沒有） */
export const AGES = { a_none: { name: '無', who: ALL, at: ['adult'] }, a_light: { name: '淡', who: ALL, at: ['adult'] }, a_mid: { name: '中', who: ALL, at: ['adult', 'elder'] }, a_deep: { name: '深', who: ['e'], at: ['elder'] } };
export const PARTS = { lids: LIDS, brow: BROWS, nose: NOSES, lips: LIPS, beard: BEARDS, mark: MARKS, age: AGES };
/** 膚色：創角選了就寫進 look.colors.skin（膚色本來就是色槽，不另開欄位） */
export const SKINS = Object.fromEntries([['s_frost', '霜白', '#fff4f0'], ['s_jade', '玉白', '#fdeee3'], ['s_warm', '暖白', '#f9e3d3'], ['s_ivory', '象牙', '#f4d9bf'], ['s_honey', '淺蜜', '#ecc4a2'], ['s_wheat', '麥色', '#e0b591'], ['s_bronze', '古銅', '#cb9672'], ['s_ruddy', '赤紅膛', '#e4a68c'], ['s_umber', '深褐', '#9c6d53'], ['s_pale', '病後蒼白', '#efe6df']].map(([id, name, hex]) => [id, { name, who: KID, hex }]));
/** 眼、眉套進規格。k：眼裂開度（成年、長者略收）；男性的眼較扁、睫毛不捲、眉較粗也較低，low 再往下壓（公釐） */
export function setEyes(s, L, B, sex, k = 1, low = 0, kx = 1) {
  const male = sex === 'm', kid = sex === 'c';
  if (L) { const m = male ? 0.84 : 1, y = m * k, [a, b, c, d] = L.lash, sq = (r) => r.map(([x, v]) => [x * kx, v * y]); s = { ...s, eye: { ...s.eye, XI: L.XI * kx, XO: L.XO * kx, CI: L.CI * y, CO: L.CO * y, up: sq(L.up), lo: sq(L.lo), close: L.close * y, crease: L.crease, iris: L.iris.map((v) => v * kx * (1 + m) / 2) }, lash: { ...s.lash, thick: s.lash.thick * a, wing: s.lash.wing * b, lower: s.lash.lower * c, curl: (s.lash.curl || 0) * d } }; }
  if (B) { const { path, half, soft, name, who, ...more } = B; void name; void who; s = { ...s, brow: { ...more, path: path.map(([x, v]) => (male ? [x < 0 ? x * 1.16 : x, v - 2.6 - low] : [x, v - low])), half: half * (male ? 1.72 : kid ? 1.15 : k < 1 ? 1.08 : 1), soft: male ? soft * 0.35 : soft } }; }
  return s;
}
/** 'k_tear+k_dimple' → 合法的記號代號（最多三個），全不合法時回傳 undefined */
export const markList = (v, ok = () => true) => { const a = [...new Set(String(v).split('+'))].filter((k) => Object.hasOwn(MARKS, k) && ok(MARKS[k])).slice(0, 3); return a.length ? a : undefined; };
/** 鬍、記號、年紀線寫進規格（head_kit 與 beard_kit 讀）。臉型 T 可以自帶 beard、mark、age */
export function dress(s, sel = {}, T = {}) {
  const beard = BEARDS[sel.beard || T?.beard], marks = markList(sel.mark || T?.mark || '') || [], ai = Object.keys(AGES).indexOf(sel.age || T?.age), paint = { ...s.paint }, brow = { ...s.brow };
  if (beard) paint.stubble = (!sel.beard && T.paint?.stubble) || beard.paint; if (ai >= 0) { paint.fold = [0, 0.12, 0.26, 0.36][ai]; paint.bag = [0.1, 0.4, 0.8, 1.1][ai]; }
  if (marks.includes('k_browscar')) brow.notchR = [0.62, 0.030];
  return { ...s, brow, paint, marks, one: T?.one, smudge: T?.smudge, odd: T?.odd, age: Math.max(0, ai), beard: beard && !/none|shadow/.test(sel.beard || T.beard) ? sel.beard || T.beard : undefined };
}
