// 陸星河、洛清漪、葉驚鴻（大比的三位對手）：站姿、小動作與守勢。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。
//   p_lu_idle：雙臂垂直，幾乎不動，偶爾抬頭看天。p_lu_star：手按胸前的絲帕，看天，再把頭歪一個很準的角度看你。
//   p_luo_idle：站得太正，兩手收在身前；隔一陣偷偷踮腳看熱鬧，又站好。p_luo_peek：踮得更高，看見了，笑，趕緊站正。
//   p_ye_idle：先看腳邊有沒有落葉。p_ye_leaf：伸掌接住一片飄下來的葉子，盯著看（頭骨的 userData.leaf 給 people/ye.js）。
import { addClips, add, drift, sm, hash } from '../anim/clips.js';
import { footPivot } from '../anim/ik.js';
import { MSTAND, BACK, fingers } from '../anim/clips_men.js';
import { WSTAND } from '../anim/clips_women.js';
import { K } from '../anim/clips_react.js';
const { sin, floor } = Math, F = (a) => a.flat(), S = MSTAND.L, note = (c) => c.rig.map.head.userData;

/* 陸星河：左右一模一樣，像一條垂線 */
const FLAT = F([[0.16, 0.12, 0.02], [0.10, 0.12, 0.01], [0.11, 0.13, 0], [0.12, 0.14, -0.01], [0.14, 0.15, -0.02]]), PLUMB = { ...S, clav: [-0.10, -0.02], u: [0.205, -0.978, -0.030], f: [0.085, -0.990, 0.110], h: [0.02, -0.995, 0.09], p: [-0.985, -0.03, 0.02], fin: FLAT, foot: [0.004, 0, 0], fr: [0, 0.10, 0], knee: [0.08, 0, 1] };
const UB = { hip: [0, -0.006, 0], hipR: [0, 0, 0], spine: [-0.006, 0, 0], chest: [-0.040, 0, 0], neck: [0.095, 0, 0], head: [-0.045, 0, 0] };
const p_lu_idle = { as: 'idle', loop: true, dur: 24, expr: {}, breathe: 0.7, look: 0.6, keys: [{ t: 0, ...MSTAND, ...UB, L: PLUMB, R: PLUMB }],
  extra(P, t) { const u = t / 12 % 1, k = sm(0.42, 0.56, u) * sm(0.92, 0.80, u); add(P, 'neck', -0.14 * k, 0, 0); add(P, 'head', -0.30 * k, 0, 0); add(P, 'chest', -0.03 * k, 0, 0); } }; // 只有這一個動作：抬頭看天
const SILK = { ...PLUMB, clav: [0.02, 0.07], ik: 1, t: [-0.030, 1.235, 0.190], e: [0.90, -0.42, 0.06], h: [-0.86, 0.50, 0.02], p: [0.10, -0.10, -0.98], fin: F([[0.20, 0.16, 0], [0.16, 0.20, 0.01], [0.18, 0.22, 0], [0.20, 0.24, 0], [0.22, 0.26, 0]]) }, SKY = { chest: [-0.090, 0, 0], neck: [-0.060, 0, 0], head: [-0.360, 0, 0] };
const p_lu_star = { dur: 6.4, out: 0.8, look: 0, breathe: 0.7, expr: { smile: 0.10 }, keys: [{ t: 0, ...MSTAND, ...UB, L: PLUMB, R: PLUMB }, { t: 1.0, ...UB, ...SKY, R: PLUMB }, { t: 1.9, ...UB, ...SKY, R: SILK }, { t: 3.2, ...UB, ...SKY, R: SILK }, { t: 3.9, ...UB, R: SILK }, { t: 4.35, ...UB, head: [-0.035, 0, 0.21], R: SILK }, { t: 5.3, ...UB, head: [-0.035, 0, 0.21], R: SILK }, { t: 6.4, ...UB, L: PLUMB, R: PLUMB }], extra() {} };
/** 守勢：右手平舉一劍，左臂仍舊垂直；全身只有一橫一豎 */
const p_lu_guard = { ...K.ward({ ...PLUMB }, K.W([0.130, 1.330, 0.350], [0.86, -0.50, -0.06], [0.02, 0.02, 1], [0, -1, 0]), { near: 'R', expr: { angry: 0.06 } }, { ...K.TALL, hipR: [0, 0.10, 0], chest: [-0.040, 0.04, 0], neck: [0.09, -0.06, 0], head: [-0.02, -0.08, 0] }), as: 'sword_guard', breathe: 0.4 };

/* 洛清漪 */
const FOLDF = F([[0.26, 0.24, 0], [0.24, 0.30, 0.02], [0.28, 0.34, 0], [0.32, 0.38, -0.01], [0.36, 0.40, -0.03]]), GF = { foot: [-0.020, 0, 0], fr: [0, 0.06, 0], knee: [0.03, 0, 1] }, qL = { ...WSTAND.L, clav: [-0.05, 0.05], ik: 1, t: [0.030, 1.070, 0.215], e: [0.90, -0.42, -0.10], h: [-0.96, -0.10, 0.14], p: [-0.12, -0.36, -0.92], fin: FOLDF, ...GF }, qR = { ...qL, t: [0.034, 1.094, 0.236] };
const QB = { hip: [0, -0.002, 0], hipR: [0, 0, 0], spine: [-0.010, 0, 0], chest: [-0.060, 0, 0], neck: [0.080, 0, 0], head: [-0.020, 0, 0] };
/** 踮腳 a 弧度，往 y 那邊探 */
const tip = (P, a) => { const [y, z] = footPivot(a); for (const s of ['L', 'R']) { add(P, `${s}.foot`, 0, y, z); add(P, `${s}.fr`, a); add(P, `${s}.toe`, -a * 0.8); } add(P, 'hip', 0, 0.078 * a, 0.026 * a); }, crane = (P, k, y) => { tip(P, 0.52 * k); add(P, 'spine', 0, y * 0.04 * k, -y * 0.05 * k); add(P, 'chest', 0.02 * k, y * 0.08 * k, -y * 0.03 * k); add(P, 'neck', -0.06 * k, y * 0.20 * k, 0); add(P, 'head', -0.05 * k, y * 0.34 * k, y * 0.05 * k); };
const p_luo_idle = { as: 'idle', loop: true, dur: 24, expr: { smile: 0.04 }, breathe: 0.8, look: 0.5, keys: [{ t: 0, ...WSTAND, ...QB, L: qL, R: qR }],
  extra(P, t) { const n = floor(t / 8), u = t - n * 8, k = sm(3.6, 4.5, u) * sm(6.5, 6.1, u); crane(P, k, hash(n + 2) < 0.5 ? 1 : -1); fingers(P, t, 'L', 0.3); } };
const WET = { ...qR, clav: [0.05, 0.06], t: [0.060, 1.330, 0.190], e: [0.86, -0.50, 0.02], h: [-0.52, 0.84, 0.08], p: [-0.40, -0.10, -0.90] };
const p_luo_peek = { dur: 5.4, out: 0.6, look: 0, breathe: 0.8, expr: { smile: 0.42, surprised: 0.12 }, keys: [{ t: 0, ...WSTAND, ...QB, L: qL, R: qR }, { t: 1.6, ...QB, R: qR }, { t: 2.3, ...QB, R: WET }, { t: 3.5, ...QB, R: WET }, { t: 4.2, ...QB, R: qR }, { t: 5.4, ...QB, L: qL, R: qR }], extra(P, t) { crane(P, sm(0.4, 1.3, t) * sm(4.1, 3.7, t) * (1 + 0.12 * sin(t * 5)), 1); add(P, 'chest', -0.03 * sm(4.1, 4.5, t) * sm(5.3, 4.9, t), 0, 0); } };
const WAVE = K.H([0.060, 1.300, 0.360], [0.84, -0.52, 0.04], [-0.40, 0.86, 0.28], [-0.10, -0.26, 0.96], 'palm', [0.02, 0.12]), LOWW = K.H([0.100, 1.060, 0.300], [0.84, -0.34, -0.30], [-0.30, 0.10, 0.94], [-0.10, 0.94, -0.10], 'soft', [0, 0.06]), p_luo_palm = { ...K.ward(LOWW, WAVE, { near: 'R', expr: { angry: 0.05 } }, { ...K.TALL, chest: [-0.05, 0.05, 0] }), as: 'palm' };

/* 葉驚鴻 */
const LOOSE = { ...S, clav: [-0.10, -0.03], u: [0.300, -0.950, -0.030], f: [0.150, -0.960, 0.235], h: [0.05, -0.980, 0.18], p: [-0.94, -0.06, -0.20], fin: 'rest' }, eL = { ...LOOSE, foot: [0.020, 0, 0.024], fr: [0, 0.22, 0], knee: [0.12, 0, 1] }, eR = { ...LOOSE, foot: [0.026, 0, -0.014], fr: [0, 0.28, 0], knee: [0.14, 0, 1] }, EB = { hip: [0.004, -0.010, 0], hipR: [0, 0.02, 0.006], spine: [0.004, 0, -0.006], chest: [-0.026, 0, 0], neck: [0.110, 0, 0], head: [-0.040, 0, 0] };
const p_ye_idle = { as: 'idle', loop: true, dur: 24, expr: {}, breathe: 1, look: 0.7, keys: [{ t: 0, ...MSTAND, ...EB, L: eL, R: eR }],
  extra(P, t) { const u = t % 12, a = sm(0.3, 0.9, u) * sm(2.6, 2.2, u), b = sm(2.3, 2.8, u) * sm(4.6, 4.0, u), k = a + b, y = a * 0.42 - b * 0.46; add(P, 'spine', 0.05 * k, 0, 0); add(P, 'chest', 0.06 * k, y * 0.16, 0); add(P, 'neck', 0.20 * k, y * 0.34, 0); add(P, 'head', 0.24 * k, y * 0.50, -y * 0.10); add(P, 'hip', 0.004 * drift(t * 0.5), 0, 0); fingers(P, t, 'L', 0.7); fingers(P, t + 2, 'R', 0.7); } }; // 左腳邊看一眼，右腳邊看一眼，才抬頭看人
const PALM = { ...eL, clav: [0, 0.06], ik: 1, t: [0.070, 1.200, 0.300], e: [0.80, -0.58, -0.10], h: [-0.30, 0.06, 0.95], p: [0.06, 0.99, -0.04], fin: F([[0.20, 0.16, 0.10], [0.12, 0.22, 0.04], [0.14, 0.26, 0], [0.18, 0.30, -0.04], [0.22, 0.32, -0.08]]) }, STARE = { ...EB, chest: [0.020, 0.03, 0], neck: [0.260, 0.06, 0], head: [0.210, 0.08, 0.02] };
const p_ye_leaf = { dur: 6.6, out: 0.7, look: 0, breathe: 0.8, expr: { surprised: 0.10 }, keys: [{ t: 0, ...MSTAND, ...EB, L: eL, R: eR }, { t: 0.7, ...EB, chest: [-0.05, 0.04, 0], neck: [0, 0.10, 0], head: [-0.24, 0.16, 0], L: eL }, { t: 1.7, ...EB, neck: [0.10, 0.08, 0], head: [-0.06, 0.12, 0], L: PALM }, { t: 2.4, ...STARE, L: PALM }, { t: 5.2, ...STARE, L: PALM }, { t: 5.8, ...EB, L: { ...PALM, t: [0.080, 1.080, 0.200], p: [-0.60, 0.40, -0.60] } }, { t: 6.6, ...EB, L: eL, R: eR }],
  extra(P, t, c) { note(c).leaf = t < 0.5 ? 0 : t < 2.0 ? (t - 0.5) / 1.5 : t < 5.5 ? 1 + 0.9 * sm(5.2, 5.5, t) : 0; add(P, 'head', 0, 0, 0.05 * sin(t * 1.1) * sm(2.6, 3.2, t) * sm(5.2, 4.8, t)); } };
const p_ye_guard = { ...K.ward({ ...K.SEAL, t: [0.050, 1.215, 0.250] }, K.W([0.190, 1.120, 0.250], [0.88, -0.44, -0.20], [-0.16, 0.62, 0.77], [0.10, -0.78, 0.62]), { expr: { angry: 0.20 } }), as: 'sword_guard' };
void BACK;
addClips({ p_lu_idle, p_lu_star, p_lu_guard, p_luo_idle, p_luo_peek, p_luo_palm, p_luo_guard: { ...p_luo_palm, as: 'guard' }, p_ye_idle, p_ye_leaf, p_ye_guard });
