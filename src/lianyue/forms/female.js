// 女性體型表（漣月以外）。座標與欄位同 male.js：公尺，Y 朝上，臉朝 +Z，+X＝角色左手。平底鞋，腳踝比漣月低。
import { womanFace } from './face_women.js';
const HR = { thumb: [9.2, 6.2, 5.0, 2.8], index: [6.0, 4.7, 4.0, 2.4], middle: [6.1, 4.8, 4.1, 2.5], ring: [5.9, 4.6, 3.9, 2.4], pinky: [5.2, 4.0, 3.4, 2.1] }, HT = { thumb: 0.0187, index: 0.0156, middle: 0.0179, ring: 0.0166, pinky: 0.0134 };
const hand = (k, fat, palm) => ({ k, fat, palm, rad: Object.fromEntries(Object.entries(HR).map(([n, r]) => [n, r.map((v) => v * k * fat)])), tip: Object.fromEntries(Object.entries(HT).map(([n, v]) => [n, v * k])) });
/** 女性可用的髮型與衣服（前面的是預設）。新做的在這裡加一行 */
export const HAIRS_F = {
  m_cloud: { name: '雲鬢半攏', parts: ['hair_men:m_cloud'], slots: ['gold', 'jade'] }, m_loose: { name: '披散長髮', parts: ['hair_men:m_loose'], slots: ['silver'] }, m_low: { name: '低束長髮', parts: ['hair_men:m_low'], slots: ['hairband', 'gold'] },
  m_braid: { name: '側編長辮', parts: ['hair_men:m_braid'], slots: ['hairband', 'gold'] }, m_tail: { name: '高束馬尾', parts: ['hair_men:m_tail'], slots: ['silver', 'jade', 'hairband'] },
};
export const OUTFITS_F = {
  liuyun: { name: '流雲仙袍', parts: ['robe_liuyun'], slots: ['a_main', 'a_teal', 'a_navy', 'gold', 'jade'] }, shuangque: { name: '霜闕銀袍', parts: ['robe_gents:shuangque'], slots: ['a_main', 'a_navy', 'silver', 'jade'] },
  xiaochuan: { name: '曉川衣', parts: ['robe_gents:xiaochuan'], slots: ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold', 'jade'] }, xingbiao: { name: '行鏢勁裝', parts: ['robe_xingbiao'], slots: ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold'] },
  m_plain: { name: '素布衣', parts: ['robe_gents:m_plain'], slots: ['a_main', 'a_teal', 'a_navy', 'gold'] },
};
const COLORS = { skin: '#ffeee3', hair: '#2f2a35', hairTip: '#4a4358', iris: '#8a5a34', a_main: '#f6f3ee', a_teal: '#5b9fa3', a_navy: '#474b6e', gold: '#d8b77a', hairband: '#c98a92', jade: '#8fd3b6' };
const look = { outfit: 'liuyun', hair: 'm_cloud', colors: {}, body: {}, face: { eye: 'apricot', pts: {} } };
const WOMAN = { sex: 'f', headK: 0.945, parts: ['head_men', 'hands_kit'], sliders: ['height', 'head', 'shoulder', 'slim', 'waist', 'leg'], hairs: HAIRS_F, outfits: OUTFITS_F, look };

export const fYouth = { ...WOMAN, id: 'fYouth', name: '女・青年', stage: 'youth', H: 1.672, face: (sel) => womanFace('youth', sel), colors: COLORS, hand: hand(1.02, 1.0, 1.0), foot: { ankleY: 0.080, ankleZ: -0.028, ballZ: 0.050, heelZ: -0.068 },
  joints: { hips: [0, 0.928, 0], spine: [0, 1.036, 0.007], chest: [0, 1.156, 0.006], neck: [0, 1.386, -0.018], head: [0, 1.455, -0.010], headTop: [0, 1.683, -0.012],
    L_shoulder: [0.035, 1.347, -0.018], L_upperArm: [0.131, 1.329, -0.020], L_forearm: [0.352, 1.320, -0.020], L_hand: [0.532, 1.312, -0.018], L_handEnd: [0.674, 1.305, -0.012],
    L_thigh: [0.070, 0.866, 0], L_calf: [0.069, 0.482, -0.008], L_foot: [0.064, 0.080, -0.028], L_toe: [0.065, 0.022, 0.060], L_toeEnd: [0.065, 0.015, 0.126] },
  torso: [[0.79, 0.092, 0.050, -0.058], [0.845, 0.117, 0.069, -0.074], [0.915, 0.128, 0.078, -0.082], [0.985, 0.118, 0.080, -0.073], [1.045, 0.104, 0.079, -0.060], [1.095, 0.097, 0.078, -0.053], [1.145, 0.098, 0.079, -0.053], [1.195, 0.105, 0.081, -0.060], [1.245, 0.114, 0.082, -0.067], [1.295, 0.122, 0.076, -0.071], [1.332, 0.119, 0.057, -0.066], [1.362, 0.092, 0.037, -0.056], [1.388, 0.052, 0.024, -0.044], [1.410, 0.034, 0.019, -0.037]],
  leg: [[0.045, 0.064, -0.028, 0.021, 0.026], [0.09, 0.064, -0.028, 0.0235, 0.028], [0.165, 0.065, -0.028, 0.026, 0.030], [0.275, 0.066, -0.028, 0.036, 0.041], [0.355, 0.067, -0.024, 0.041, 0.047], [0.430, 0.068, -0.015, 0.0385, 0.043], [0.482, 0.069, -0.008, 0.040, 0.0445], [0.555, 0.070, -0.004, 0.0445, 0.050], [0.660, 0.071, 0, 0.054, 0.061], [0.775, 0.070, 0.002, 0.064, 0.071], [0.875, 0.063, 0, 0.066, 0.075], [0.945, 0.055, 0.002, 0.051, 0.061], [1.010, 0.046, 0.006, 0.027, 0.035]],
  arm: [[0.082, 1.325, -0.020, 0.041, 0.042], [0.131, 1.328, -0.020, 0.040, 0.041], [0.178, 1.328, -0.020, 0.036, 0.037], [0.240, 1.325, -0.020, 0.032, 0.033], [0.315, 1.322, -0.020, 0.0275, 0.029], [0.352, 1.320, -0.020, 0.0265, 0.028], [0.405, 1.318, -0.019, 0.0275, 0.029], [0.468, 1.315, -0.018, 0.0235, 0.0245], [0.532, 1.312, -0.018, 0.0172, 0.0210]],
  neck: { y: [1.352, 1.492], z: [-0.012, -0.002], rx: 0.0304, rz: 0.0294 }, trap: { a: [0.020, 1.366, -0.016], b: [0.098, 1.332, -0.020], r: 0.011, k: 0.032 }, pec: { c: [0.050, 1.236, 0.057], r: [0.052, 0.050, 0.042], k: 0.050 },
  head: { c: [0, 1.578, -0.012], r: [0.0830, 0.100, 0.0965], chin: [0, 1.4255, 0.072], eyeY: 1.518, eyeX: 0.0398, noseTip: [0, 1.488, 0.097], mouth: [0, 1.460, 0.082], browY: 1.542, hairlineY: 1.603, earY: 1.503, earX: 0.0725, earZ: -0.012 } };
/** 成年：同一副骨架長五公分，肩頸更穩、腰背厚一點 */
const grown = (F) => { const k = 1.026, r = (rows, m) => rows.map(([a, ...v]) => [a * k, ...v.map((x, i) => x * (m[i] ?? k))]), mv = (p, d = 1) => [p[0] * k, p[1] * k, p[2] * d], dy = F.joints.head[1] * (k - 1), hd = (p) => [p[0], p[1] + dy, p[2]], H = F.head;
  return { ...F, H: +(F.H + dy).toFixed(3), foot: Object.fromEntries(Object.entries(F.foot).map(([a, v]) => [a, v * k])), joints: Object.fromEntries(Object.entries(F.joints).map(([n, p]) => [n, /^head/.test(n) ? hd(p) : mv(p, k)])), torso: r(F.torso, [1.040, 1.05, 1.05]), leg: r(F.leg, [k, k, 1.035, 1.035]), arm: F.arm.map((v) => v.map((x) => x * k)),
    neck: { ...F.neck, y: [F.neck.y[0] * k, F.neck.y[1] + dy], rx: 0.0315, rz: 0.0304 }, trap: { ...F.trap, a: mv(F.trap.a), b: mv(F.trap.b) }, pec: { ...F.pec, c: mv(F.pec.c, 1.04), r: F.pec.r.map((v) => v * k) },
    head: { ...H, c: hd(H.c), chin: [0, H.chin[1] + dy - 0.003, H.chin[2]], noseTip: hd(H.noseTip), mouth: [0, H.mouth[1] + dy - 0.002, H.mouth[2]], eyeY: H.eyeY + dy, browY: H.browY + dy, hairlineY: H.hairlineY + dy, earY: H.earY + dy } }; };
export const fAdult = { ...grown(fYouth), id: 'fAdult', name: '女・成年', stage: 'adult', face: (sel) => womanFace('adult', sel), hand: hand(1.05, 1.03, 1.02), clips: { idle: 'w_idle_lady' },
  colors: { ...COLORS, skin: '#fdeadd', hair: '#2a2730', hairTip: '#3d3a4c', iris: '#7a5238', a_main: '#f1ece2', a_teal: '#4b8791', a_navy: '#3a3f60', hairband: '#a8656f' } };
