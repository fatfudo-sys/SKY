// 長者的臉：由男、女成年底稿老去而來。老不是只加線：上瞼蓋下來、眼窩與顴下凹、下瞼浮、嘴角與下顎線往下鬆、唇變薄、鼻與耳看起來長大一點；
// 骨相仍要有份量，每一張都有自己的性格。長者只給 NPC 用。
import { pack, faceSpec, SQUARE } from './face_presets.js';
import { BASE_M } from './face_men.js';
import { BASE_F } from './face_women.js';
/** 成年底稿 → 長者底稿。w：女性的老態收一點 */
const aged = (b, w) => ({ ...b,
  sect: b.sect.map(([y, x, a, c, d]) => [y, y < 1.500 && y > 1.440 ? x * (1.012 + 0.022 * w) : x, a, c, d]),
  shape: { ...b.shape, apple: 0, socket: b.shape.socket + 1.2 * w, inner: b.shape.inner + 0.8 * w, hollow: b.shape.hollow + 1.4 * w, zygoma: b.shape.zygoma + 0.6, naso: 1.1 * w, bagz: 1.3 * w, jowl: 1.8 * w },
  nose: { ...b.nose, h: b.nose.h * 1.03, wing: b.nose.wing + 0.3 }, mouth: { ...b.mouth, up: b.mouth.up * 0.72, lo: b.mouth.lo * 0.78, curve: b.mouth.curve - 0.6 }, ear: { ...b.ear, k: b.ear.k * 1.08 },
  lash: { ...b.lash, thick: b.lash.thick * 0.72, wing: b.lash.wing * 0.4, lower: b.lash.lower * 0.6, curl: b.lash.curl ? 0.35 : 0 },
  paint: { ...b.paint, blush: 0.05, lip: b.paint.lip * 0.62, stubble: 0, contour: 0.30, cheek: 0.42 },
  hairline: { ...b.hairline, up: (b.hairline.up || 0) + 0.004 } });
const BASE = { m: aged(BASE_M.adult, 1), f: aged(BASE_F.adult, 0.72) };
/** 六張臉，男女共用；beard 只在男長者身上有作用 */
export const FACES_E = {
  e_pine: { name: '枯松長臉', who: ['e'], long: 1.10, chin: 0.92, jaw: 0.925, cheek: 0.955, temple: 0.975, edge: -0.002, shape: { hollow: 5.2, zygoma: 5.2, socket: 6.4, chinW: 10 }, lids: 'e_single', brow: 'b_straight', nose: 'n_straight', lips: 'l_thin', beard: 'h_goat', age: 'a_deep', paint: { cheek: 0.6 } },
  e_fortune: { name: '福相圓臉', who: ['e'], long: 0.955, chin: 1.55, jaw: 1.20, cheek: 1.085, temple: 1.0, edge: 0.005, gap: 0.0010, shape: { hollow: 0, apple: 3.2, zygoma: 1.2, socket: 3.4, jowl: 3.4, chinW: 16, jaw: 1.0 }, ear: 1.22, low: -2.4, calm: true, lids: 'e_smile', brow: 'b_short', nose: 'n_lion', lips: 'l_smile', beard: 'h_tash', age: 'a_mid', paint: { blush: 0.20 } },
  e_eagle: { name: '鷹鼻深目', who: ['e'], long: 1.04, chin: 1.02, jaw: 0.985, cheek: 1.000, temple: 0.98, edge: -0.008, gap: -0.0008, shape: { brow: 6.0, socket: 7.0, inner: 5.4, hollow: 4.4, zygoma: 4.8, nasion: 4.6, chin: 4.2 }, lids: 'e_cold', brow: 'b_flying', nose: 'n_hook', lips: 'l_down', beard: 'h_none', age: 'a_deep' },
  e_ruddy: { name: '紅膛寬臉', who: ['e'], long: 0.995, chin: 1.35, jaw: 1.145, cheek: 1.075, temple: 1.015, edge: -0.004, square: SQUARE, shape: { apple: 1.6, hollow: 1.0, brow: 5.0, zygoma: 3.6, chinW: 15 }, ear: 1.12, lids: 'e_almond', brow: 'b_flame', nose: 'n_broad', lips: 'l_wide', beard: 'h_flame', age: 'a_mid', paint: { blush: 0.30, side: 1.2 } },
  e_kind: { name: '慈眉瘦臉', who: ['e'], long: 1.030, chin: 0.98, jaw: 0.965, cheek: 0.985, temple: 0.995, edge: 0.003, gap: 0.0004, shape: { hollow: 3.0, zygoma: 3.0, brow: 2.6 }, low: -1.4, calm: true, lids: 'e_smile', brow: 'b_long', nose: 'n_straight', lips: 'l_smile', beard: 'h_long', age: 'a_deep' },
  e_general: { name: '方頜老將', who: ['e'], long: 1.020, chin: 1.38, jaw: 1.125, cheek: 1.030, temple: 1.0, edge: -0.012, square: SQUARE, shape: { brow: 5.6, jaw: 4.2, hollow: 2.6, chin: 4.2, chinW: 15 }, ear: 1.06, lids: 'e_phoenix', brow: 'b_heavy', nose: 'n_straight', lips: 'l_down', beard: 'h_short', age: 'a_mid', mark: 'k_cheekscar' },
};
/** 眼瞼鬆：上緣往下蓋、眼尾垂一點 */
const hood = (e, w) => { const sg = (x) => Math.max(0, (x - 4) / 18), d = (r, k) => r.map(([x, y]) => [x, y - k * sg(x) * w]); return { ...e, CO: e.CO - 1.5 * sg(e.XO) * w, up: d(e.up, 1.5), lo: d(e.lo, 1.5) }; };
export const elderFace = (sex, sel = {}) => {
  const T = (sel.type?.shape ? sel.type : FACES_E[sel.type]) || FACES_E[sex === 'm' ? 'e_kind' : 'e_fortune'], w = sex === 'm' ? 1 : 0.7, t = sex === 'm' ? T : { ...T, beard: 'h_none', brow: { b_flame: 'b_flying', b_heavy: 'b_sword', b_long: 'b_worry' }[T.brow] || T.brow, mark: undefined, chin: Math.max(1.10, 1 + (T.chin - 1) * 0.65), jaw: 1 + (T.jaw - 1) * 0.65, nose: { n_lion: 'n_broad', n_broad: 'n_straight' }[T.nose] || T.nose };
  const s = faceSpec(BASE[sex], t, { ...sel, ...(sex === 'f' && { beard: undefined }) }, sex, sex === 'm' ? 0.80 : 0.82, sex === 'm' ? 2.4 : 0); return pack({ ...s, calm: T.calm, eye: hood(s.eye, w) });
};
