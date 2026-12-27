// 男性體型表。座標：公尺，Y 朝上，臉朝 +Z，+X＝角色左手；欄位與 core/anatomy.js 相同。
//   torso [y, 半寬, 前緣 z, 後緣 z]；leg [y, cx, cz, rx, rz]；arm [x, cy, cz, ry, rz]；trap 斜方肌膠囊；pec 胸板（平而寬，只加一點厚度）
import { FACE_MEN } from './face_men.js';

/** 手：k 相對漣月的長度、fat 指粗、palm 掌寬。rad／tip 給握持用（公釐／公尺） */
const HR = { thumb: [9.2, 6.2, 5.0, 2.8], index: [6.0, 4.7, 4.0, 2.4], middle: [6.1, 4.8, 4.1, 2.5], ring: [5.9, 4.6, 3.9, 2.4], pinky: [5.2, 4.0, 3.4, 2.1] }, HT = { thumb: 0.0187, index: 0.0156, middle: 0.0179, ring: 0.0166, pinky: 0.0134 };
const hand = (k, fat, palm) => ({ k, fat, palm, rad: Object.fromEntries(Object.entries(HR).map(([n, r]) => [n, r.map((v) => v * k * fat)])), tip: Object.fromEntries(Object.entries(HT).map(([n, v]) => [n, v * k])) });
/** 腿加長 d 公尺：腳踝以下不動，小腿、大腿依比例拉長，髖以上整段上移。表仍以原身高書寫，好對照臉型 */
const tall = (F, d) => {
  const y0 = F.joints.L_foot[1], y1 = F.joints.L_thigh[1], Y = (y) => y + d * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), J = (a) => [a[0], Y(a[1]), a[2]], H = F.head, up = (o) => ({ ...o, a: J(o.a), b: J(o.b) });
  return { ...F, H: +(F.H + d).toFixed(3), joints: Object.fromEntries(Object.entries(F.joints).map(([k, a]) => [k, J(a)])), torso: F.torso.map(([y, ...r]) => [Y(y), ...r]), leg: F.leg.map(([y, ...r]) => [Y(y), ...r]), arm: F.arm.map(([x, y, ...r]) => [x, Y(y), ...r]),
    neck: { ...F.neck, y: F.neck.y.map(Y) }, trap: up(F.trap), pec: { ...F.pec, c: J(F.pec.c) }, head: { ...H, c: J(H.c), chin: J(H.chin), noseTip: J(H.noseTip), mouth: J(H.mouth), eyeY: H.eyeY + d, browY: H.browY + d, hairlineY: H.hairlineY + d, earY: H.earY + d } };
};
/** 依設定圖把上身收窄：胸腰 k1、胯 k2、肩 ks 倍，手臂接著肩頭內移，臂長 ka 倍 */
const trim = (F, k1, k2, ks, ka) => {
  const yh = F.torso[1][0], yc = F.torso[7][0], K = (y) => k2 + (k1 - k2) * Math.min(1, Math.max(0, (y - yh) / (yc - yh))), a0 = F.joints.L_upperArm[0], X = (x) => (x < a0 ? x * ks : a0 * ks + (x - a0) * ka), yn = F.torso.at(-3)[0];
  return { ...F, torso: F.torso.map(([y, x, ...r]) => [y, y < yn ? x * K(y) : x, ...r]), arm: F.arm.map(([x, ...r]) => [X(x), ...r]), joints: Object.fromEntries(Object.entries(F.joints).map(([k, a]) => [k, /houlder|Arm|arm|_hand/.test(k) ? [X(a[0]), a[1], a[2]] : a])),
    trap: { ...F.trap, b: [F.trap.b[0] * ks, F.trap.b[1], F.trap.b[2]] }, pec: { ...F.pec, c: [F.pec.c[0] * k1, F.pec.c[1], F.pec.c[2]], r: [F.pec.r[0] * k1, F.pec.r[1], F.pec.r[2]] } };
};
const MEN = { sex: 'm', headK: 0.95, parts: ['head_men', 'hands_kit'], sliders: ['height', 'head', 'shoulder', 'slim', 'waist', 'leg'],
  hairs: {
    m_crane: { name: '鶴雲高冠', parts: ['hair_men:m_crane'], slots: ['gold', 'jade', 'a_navy'] },
    m_half: { name: '半束小冠', parts: ['hair_men:m_half'], slots: ['silver', 'jade'] }, m_tail: { name: '高束馬尾', parts: ['hair_men:m_tail'], slots: ['silver', 'jade', 'hairband'] }, m_loose: { name: '披散長髮', parts: ['hair_men:m_loose'], slots: ['silver'] },
    m_low: { name: '低束長髮', parts: ['hair_men:m_low'], slots: ['hairband', 'gold'] }, m_short: { name: '武人短束', parts: ['hair_men:m_short'], slots: ['hairband', 'gold'] },
    m_cloud: { name: '雲鬢半攏', parts: ['hair_men:m_cloud'], slots: ['gold', 'jade'] }, m_braid: { name: '側編長辮', parts: ['hair_men:m_braid'], slots: ['hairband', 'gold'] }, m_plain: { name: '素束髮', parts: ['hair_plain'], slots: ['silver'] } },
  outfits: {
    wuxiu: { name: '獅麟戰鎧', parts: ['robe_shilin'], slots: ['a_main', 'a_teal', 'a_navy', 'iron', 'leather', 'gold', 'jade'] }, liuyun: { name: '流雲仙袍', parts: ['robe_liuyun'], slots: ['a_main', 'a_teal', 'a_navy', 'gold', 'jade'] },
    xiaochuan: { name: '曉川衣', parts: ['robe_gents:xiaochuan'], slots: ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold', 'jade'] }, xingbiao: { name: '行鏢勁裝', parts: ['robe_xingbiao'], slots: ['a_main', 'a_teal', 'a_navy', 'hairband', 'gold'] },
    shuangque: { name: '霜闕銀袍', parts: ['robe_gents:shuangque'], slots: ['a_main', 'a_navy', 'silver', 'jade'] },
    m_plain: { name: '素布衣', parts: ['robe_gents:m_plain'], slots: ['a_main', 'a_teal', 'a_navy', 'gold'] } },
  clips: { idle: 'm_idle', walk: 'm_walk', run: 'm_run', brake: 'm_brake', portrait: 'm_portrait' } };
const COLORS = { hair: '#282930', hairTip: '#323847', iris: '#c9812b', a_main: '#f3efe6', a_teal: '#458790', a_navy: '#35406a', gold: '#d8b77a', hairband: '#e7a57c', jade: '#84cfb0' };
const look = { outfit: 'wuxiu', hair: 'm_crane', colors: {}, body: {}, face: { eye: 'apricot', pts: {} } };

export const mYouth = tall(trim({ ...MEN, id: 'mYouth', name: '男・青年', stage: 'youth', H: 1.812, face: FACE_MEN.mYouth, look, colors: { ...COLORS, skin: '#f9e3d3' }, hand: hand(1.20, 1.10, 1.10), foot: { ankleY: 0.088, ankleZ: -0.030, ballZ: 0.058, heelZ: -0.078 },
  joints: { hips: [0, 1.000, 0], spine: [0, 1.115, 0.006], chest: [0, 1.245, 0.004], neck: [0, 1.510, -0.020], head: [0, 1.590, -0.010], headTop: [0, 1.812, -0.012],
    L_shoulder: [0.040, 1.474, -0.020], L_upperArm: [0.166, 1.453, -0.022], L_forearm: [0.431, 1.443, -0.022], L_hand: [0.656, 1.434, -0.020], L_handEnd: [0.820, 1.426, -0.013],
    L_thigh: [0.084, 0.935, 0], L_calf: [0.083, 0.525, -0.008], L_foot: [0.078, 0.088, -0.030], L_toe: [0.080, 0.024, 0.074], L_toeEnd: [0.080, 0.016, 0.152] },
  torso: [[0.86, 0.108, 0.058, -0.066], [0.92, 0.124, 0.076, -0.082], [0.99, 0.123, 0.081, -0.086], [1.06, 0.111, 0.078, -0.073], [1.12, 0.106, 0.079, -0.061], [1.18, 0.112, 0.083, -0.064], [1.25, 0.127, 0.086, -0.076], [1.32, 0.144, 0.090, -0.087], [1.385, 0.153, 0.088, -0.089], [1.43, 0.145, 0.077, -0.068], [1.465, 0.102, 0.052, -0.046], [1.495, 0.050, 0.034, -0.032], [1.52, 0.036, 0.028, -0.026], [1.545, 0.032, 0.026, -0.022]],
  leg: [[0.05, 0.078, -0.030, 0.028, 0.034], [0.10, 0.078, -0.030, 0.031, 0.036], [0.18, 0.079, -0.030, 0.033, 0.039], [0.30, 0.080, -0.030, 0.042, 0.049], [0.385, 0.081, -0.026, 0.046, 0.053], [0.465, 0.082, -0.016, 0.043, 0.048], [0.525, 0.083, -0.008, 0.045, 0.050], [0.60, 0.083, -0.004, 0.050, 0.057], [0.70, 0.082, 0, 0.059, 0.068], [0.82, 0.078, 0.002, 0.069, 0.081], [0.90, 0.070, 0, 0.070, 0.084], [0.98, 0.062, 0.002, 0.060, 0.071], [1.05, 0.050, 0.006, 0.032, 0.042]],
  arm: [[0.090, 1.441, -0.022, 0.048, 0.051], [0.166, 1.446, -0.022, 0.045, 0.051], [0.221, 1.450, -0.022, 0.044, 0.046], [0.296, 1.449, -0.022, 0.040, 0.041], [0.387, 1.445, -0.022, 0.034, 0.035], [0.431, 1.443, -0.022, 0.033, 0.034], [0.496, 1.440, -0.021, 0.036, 0.036], [0.577, 1.437, -0.020, 0.030, 0.031], [0.656, 1.434, -0.020, 0.0225, 0.0275]],
  neck: { y: [1.47, 1.627], z: [-0.003, 0.007], rx: 0.0380, rz: 0.0366 }, trap: { a: [0.028, 1.468, -0.016], b: [0.128, 1.452, -0.022], r: 0.020, k: 0.034 }, pec: { c: [0.062, 1.358, 0.048], r: [0.078, 0.060, 0.030], k: 0.050 },
  head: { c: [0, 1.709, -0.012], r: [0.0835, 0.103, 0.1005], chin: [0, 1.5530, 0.080], eyeY: 1.6525, eyeX: 0.0390, noseTip: [0, 1.6215, 0.101], mouth: [0, 1.5915, 0.083], browY: 1.6755, hairlineY: 1.7405, earY: 1.6355, earX: 0.076, earZ: -0.014 } }, 0.82, 0.92, 0.88, 0.95), 0.030);

export const mAdult = tall(trim({ ...MEN, clips: { ...MEN.clips, idle: 'm_idle_lord' }, id: 'mAdult', name: '男・成年', stage: 'adult', H: 1.842, face: FACE_MEN.mAdult, look, colors: { ...COLORS, skin: '#f6dccb', iris: '#b87428', iron: '#434145', leather: '#5e3d2d', gold: '#cdb07c', a_navy: '#2c3459', a_teal: '#3b7a85', a_main: '#efe9de' }, hand: hand(1.24, 1.18, 1.14), foot: { ankleY: 0.090, ankleZ: -0.030, ballZ: 0.060, heelZ: -0.080 },
  joints: { hips: [0, 1.015, 0], spine: [0, 1.132, 0.006], chest: [0, 1.264, 0.004], neck: [0, 1.538, -0.022], head: [0, 1.620, -0.011], headTop: [0, 1.842, -0.012],
    L_shoulder: [0.043, 1.504, -0.022], L_upperArm: [0.175, 1.481, -0.024], L_forearm: [0.447, 1.471, -0.024], L_hand: [0.677, 1.462, -0.022], L_handEnd: [0.847, 1.454, -0.015],
    L_thigh: [0.087, 0.948, 0], L_calf: [0.086, 0.533, -0.008], L_foot: [0.081, 0.090, -0.030], L_toe: [0.083, 0.025, 0.076], L_toeEnd: [0.083, 0.016, 0.156] },
  torso: [[0.872, 0.112, 0.062, -0.070], [0.932, 0.133, 0.083, -0.088], [1.004, 0.135, 0.090, -0.094], [1.075, 0.119, 0.085, -0.079], [1.136, 0.114, 0.086, -0.066], [1.198, 0.120, 0.090, -0.068], [1.268, 0.136, 0.093, -0.083], [1.342, 0.147, 0.093, -0.095], [1.410, 0.158, 0.092, -0.095], [1.457, 0.149, 0.084, -0.075], [1.493, 0.104, 0.057, -0.050], [1.524, 0.054, 0.038, -0.035], [1.550, 0.039, 0.031, -0.028], [1.576, 0.035, 0.029, -0.024]],
  leg: [[0.05, 0.081, -0.030, 0.029, 0.035], [0.102, 0.081, -0.030, 0.032, 0.038], [0.183, 0.082, -0.030, 0.035, 0.041], [0.305, 0.083, -0.030, 0.045, 0.052], [0.391, 0.084, -0.026, 0.049, 0.056], [0.472, 0.085, -0.016, 0.046, 0.051], [0.533, 0.086, -0.008, 0.048, 0.053], [0.61, 0.086, -0.004, 0.053, 0.061], [0.71, 0.085, 0, 0.063, 0.073], [0.832, 0.081, 0.002, 0.073, 0.086], [0.913, 0.073, 0, 0.074, 0.089], [0.994, 0.064, 0.002, 0.063, 0.075], [1.065, 0.052, 0.006, 0.034, 0.044]],
  arm: [[0.093, 1.467, -0.024, 0.053, 0.056], [0.175, 1.473, -0.024, 0.048, 0.054], [0.231, 1.478, -0.024, 0.047, 0.049], [0.309, 1.477, -0.024, 0.043, 0.044], [0.401, 1.473, -0.024, 0.037, 0.038], [0.447, 1.471, -0.024, 0.037, 0.038], [0.513, 1.468, -0.023, 0.040, 0.041], [0.596, 1.465, -0.022, 0.033, 0.034], [0.677, 1.462, -0.022, 0.0240, 0.0290]],
  neck: { y: [1.50, 1.660], z: [-0.004, 0.007], rx: 0.0408, rz: 0.0392 }, trap: { a: [0.030, 1.497, -0.017], b: [0.138, 1.481, -0.024], r: 0.023, k: 0.036 }, pec: { c: [0.066, 1.384, 0.053], r: [0.084, 0.062, 0.032], k: 0.052 },
  head: { c: [0, 1.739, -0.012], r: [0.0840, 0.103, 0.1010], chin: [0, 1.5705, 0.082], eyeY: 1.6825, eyeX: 0.0393, noseTip: [0, 1.6490, 0.103], mouth: [0, 1.6147, 0.084], browY: 1.7030, hairlineY: 1.7720, earY: 1.6645, earX: 0.077, earZ: -0.014 } }, 0.86, 0.94, 0.91, 0.95), 0.028);
