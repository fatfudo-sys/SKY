// 幼年的基本動作：站、走、跑、展示。尺寸寫法同 clips_men.js（漣月的單位，ik.js 依體格換算）。
// 孩子的樣子：站不住，腳跟一直離地，兩手抓著腰帶，常轉頭；走路步子短、腳步密、手臂甩得開；跑起來膝蓋抬高、身體一顛一顛。
import { addClips, add, set, lerp, sm } from './clips.js';
import { flatten, footPivot } from './ik.js';
import { MSTAND, foot, fingers, halt } from './clips_men.js';
import { overlay, step, walkSpec, runSpec, walkBody, runBody, sprintOf, strideOf } from './gait.js';
import { stand } from './stand.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, wrap1 = (x) => ((x % 1) + 1) % 1;

/** 以孩子身上的位置（靜止座標、公尺）寫手腕目標 → 漣月的單位 */
const K = (0.1752 + 0.1452) / (0.2102 + 0.1652); export const at = (x, y, z) => [0.125 + (x - 0.098) / K, 1.338 + (y - 1.040) / K, -0.020 + (z + 0.018) / K];
const SIDE = { ...MSTAND.L, u: [0.27, -0.95, 0.03], f: [0.16, -0.95, 0.26], h: [0.10, -0.95, 0.28], p: [-0.95, -0.10, 0.22], fin: 'soft', foot: [0.004, 0, 0], fr: [0, 0.10, 0], knee: [0.10, 0, 1] };
export const CSTAND = { ...MSTAND, hip: [0, -0.006, 0], chest: [-0.03, 0, 0], head: [-0.01, 0, 0], L: SIDE, R: SIDE };
const BELT = { ...SIDE, clav: [0.01, 0.05], ik: 1, t: at(0.062, 0.838, 0.142), e: [0.95, -0.25, -0.35], h: [-0.86, -0.18, -0.10], p: [-0.12, -0.30, -0.94], fin: [[0.50, 0.35, 0], [0.95, 1.10, 0], [1.00, 1.15, 0], [1.05, 1.15, 0], [1.05, 1.15, 0]].flat() };
export { overlay };
/** 雙腳一起踮：a 弧度；S 指定單腳 */
const tiptoe = (P, a, sides = ['L', 'R']) => { const [y, z] = footPivot(a); for (const S of sides) { add(P, `${S}.foot`, 0, y, z); add(P, `${S}.fr`, a); add(P, `${S}.toe`, -a * 0.8); } };

/** 小動作：抓後腦、踢石子、踮腳張望、低頭看鞋尖 */
const FID = [
  { hold: 1.5, in: 0.9, arc: ['R.t', 0.030, 0, 0.060], pose: flatten({ chest: [-0.02, 0.03, -0.02], neck: [0.05, 0.02, 0], head: [0.06, 0.05, 0.05], R: { clav: [0.02, 0.04], ik: 1, t: at(0.066, 1.135, 0.165), e: [0.84, -0.54, 0.02], h: [-0.62, 0.78, -0.05], p: [-0.40, -0.25, -0.88], fin: 'cup' } }), live: (P, x, w) => { const q = sin(x * 9) * sm(0.8, 1.1, x) * w; add(P, 'R.t', 0.008 * q, 0, 0); add(P, 'head', 0, 0.015 * q, 0); } }, // 揉揉眼睛
  { hold: 1.4, leg: 1, pose: flatten({ neck: [0.10, 0.04, 0], head: [0.26, 0.10, 0] }), live: (P, x, w, S, c) => { const s = sin(min(1, max(0, (x - 0.7) / 0.9)) * TAU - PI / 2) * 0.5 + 0.5, k = w * s, a = 0.22 * w * (1 - s), [y, z] = footPivot(a); add(P, `${S}.foot`, 0, y + 0.032 * k + 0.012 * w, z - 0.05 * w + 0.115 * k); add(P, `${S}.fr`, a - 0.30 * k); add(P, `${S}.toe`, -a); if (c.plant) c.plant[S === 'L' ? 0 : 1] = 0; } },
  { hold: 1.8, pose: flatten({ chest: [-0.06, 0, 0], neck: [-0.08, 0, 0], head: [-0.10, 0, 0] }), live: (P, x, w) => { tiptoe(P, 0.50 * w); add(P, 'hip', 0, 0.034 * w, 0.030 * w); add(P, 'neck', 0, 0.16 * sin(x * 1.7) * w, 0); add(P, 'head', 0, 0.30 * sin(x * 1.7) * w, 0); } },
  { hold: 1.6, pose: flatten({ spine: [0.04, 0, 0], neck: [0.14, 0, 0], head: [0.34, 0, 0.04] }), live: (P, x, w) => { for (const [S, e] of [['L', 0], ['R', PI]]) add(P, `${S}.fr`, 0, -0.30 * w * max(0, sin(x * 5 + e)), 0); } },
];
/** 站：孩子站不久，重心換得勤、腳常挪；抓著腰帶，過一會兒又放下；常轉頭、踢石子、踮腳張望，也有發呆的時候 */
const KID = { x: 0.004, z: [-0.015, 0.080], yaw: [0.08, 0.40], heel: [0.40, 0.34], step: 0.034, shift: 0.60, roll: 0.052, turn: 0.055, ks: 0.075, kf: 0.22, hz: 0.002, T: [7, 5.5], slow: 0.80, tilt: 0.35, look: 0.72, first: -1, fidT: 14, poseT: 22, fid: FID, poses: [flatten({ L: { ...SIDE, ik: 0 }, R: { ...SIDE, ik: 0 } }), null, flatten({ L: { ...SIDE, ik: 0 }, R: { ...SIDE, ik: 0 } }), Object.assign(flatten({ L: { ...SIDE, clav: [-0.02, -0.05], ik: 1, t: [0.045, 1.070, -0.150], e: [0.80, -0.42, -0.42], h: [-0.95, -0.12, -0.02], p: [0.02, 0.50, -0.85] }, R: { ...SIDE, clav: [-0.02, -0.05], ik: 1, t: [0.030, 1.045, -0.172], e: [0.80, -0.42, -0.42], h: [-0.95, -0.12, -0.02], p: [0.02, 0.50, -0.85] } }), { back: 'LR' })] };
const c_idle = { loco: 'idle', as: 'idle', loop: true, dur: 24, expr: { smile: 0.22 }, breathe: 0.9, look: 1, keys: [{ t: 0, ...CSTAND, L: BELT, R: BELT }], extra: (P, t, c) => stand(P, t, c, KID) };
const c_portrait = { as: 'portrait', loop: true, dur: 8, expr: { smile: 0.20 }, breathe: 0, look: 0, still: true, keys: [{ t: 0, ...CSTAND }] };
const c_walk_held = { as: 'walk', loop: true, dur: 1, gait: { speed: 1.35, step: 0.43, pow: 0.62 }, expr: { smile: 0.25 }, breathe: 0.4, look: 0.9, keys: [{ t: 0, ...CSTAND }],
  extra(P, t, { phase: f, stride: D, k }) {
    const st = 0.60, c = f * TAU, o = { D: D * st, st, lift: 0.070, heel: 0.80, strike: 0.26, yaw: 0.06, x: 0.002, z0: 0.012 }; foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o); const s = sin(c), n = cos(c);
    set(P, 'hip', s * 0.013, -0.018 - 0.020 * cos(c * 2 - 0.35), 0.012); set(P, 'hipR', 0.02, -n * 0.11 * k, s * 0.030 * k); add(P, 'spine', 0.01, n * 0.05 * k, -s * 0.030 * k); add(P, 'chest', 0.012 * cos(c * 2 + 0.5), n * 0.17 * k, -s * 0.020 * k); add(P, 'neck', 0, -n * 0.05 * k, 0); add(P, 'head', 0.020 * cos(c * 2 - 0.6), -n * 0.05 * k, s * 0.030);
    for (const [S, e] of [['L', 1], ['R', -1]]) { const a = e * sin(c - 1.72) * k, b = e * sin(c - 2.10) * k, d = e * sin(c - 2.5) * k; add(P, `${S}.u`, 0.07, 0.02 * a * a, 0.58 * a); add(P, `${S}.f`, 0.05 - 0.06 * max(0, b), 0.10 * max(0, b), 0.10 + 0.60 * b); add(P, `${S}.h`, 0.02, 0.05, 0.05 + 0.60 * d); fingers(P, t * 4, S, 0.6); set(P, `${S}.knee`, 0.05, 0, 1); }
  } };
const RUNARM = { ...SIDE, u: [0.36, -0.86, -0.22], f: [0.06, 0.08, 0.98], h: [0, 0.16, 0.98], p: [-0.98, -0.06, -0.06], fin: [[0.40, 0.4, 0], [0.80, 0.9, 0], [0.85, 0.95, 0], [0.9, 0.95, 0], [0.9, 0.95, 0]].flat() };
const c_run_held = { as: 'run', loop: true, dur: 1, gait: { speed: 4.4, step: 1.30, pow: 0.82 }, expr: { smile: 0.30 }, breathe: 0.3, look: 0.6, keys: [{ t: 0, ...CSTAND, spine: [0.08, 0, 0], chest: [0.02, 0, 0], neck: [-0.08, 0, 0], head: [-0.10, 0, 0], L: RUNARM, R: RUNARM }],
  extra(P, t, { phase: f, stride: D, k, r = 1 }) {
    const g = sm(0.75, 1.75, r), st = min(0.32, max(0.120, lerp(0.74, 0.80, g) / D)), c = f * TAU, o = { D: D * st, st, lift: lerp(0.13, 0.20, g), kick: lerp(0.13, 0.20, g), heel: lerp(0.75, 0.90, g), strike: lerp(-0.02, -0.12, g), yaw: 0.05, x: -0.006, z0: lerp(-0.03, -0.07, g) }; foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o);
    const p = c - st * PI, s = cos(p), n = cos(c), b = cos(2 * p); set(P, 'hip', s * 0.010, lerp(-0.030, -0.026, g) - lerp(0.036, 0.060, g) * b, 0.03); set(P, 'hipR', lerp(0.08, 0.17, g), -n * 0.15 * k, s * 0.03); add(P, 'spine', 0.02 * b, n * 0.08 * k, 0); add(P, 'chest', 0.03 * cos(2 * p - 0.6), n * 0.20 * k, 0); add(P, 'neck', -0.02 * b, -n * 0.07, 0); add(P, 'head', -0.035 * cos(2 * p - 0.8), -n * 0.07, s * 0.03);
    for (const [S, e] of [['L', 1], ['R', -1]]) { const a = e * sin(c - 1.7), q = e * sin(c - 2.0); add(P, `${S}.u`, 0.04, 0.12 * a * a, 0.70 * a); add(P, `${S}.f`, -0.12 * max(0, q), 0.45 * q, 0); add(P, `${S}.h`, -0.12 * max(0, q), 0.50 * q, 0); set(P, `${S}.knee`, 0.04, 0, 1); }
  } };
/** 走、慢跑（空手）：步子輕快，手甩得比大人開，掌心朝腿；頭跟著一點一點 */
const swingArm = { ...SIDE, u: [0.330, -0.940, -0.040], f: [0.230, -0.930, 0.260], h: [0.14, -0.945, 0.27], p: [-0.96, -0.16, -0.18] }, GO = { x: 0.002, yaw: 0.07, sway: 0.016, roll: 0.033, yawP: 0.075, a: 0.305, e: 0.18, kp: 0.05 };
const c_walk = { loco: 'walk', as: 'walk', loop: true, dur: 1, gait: { speed: 1.35, step: 0.61, pow: 0.58 }, expr: { smile: 0.25 }, breathe: 0.4, look: 0.9, keys: [{ t: 0, ...CSTAND, L: swingArm, R: swingArm }], extra(P, t, c) { step(P, c, walkSpec(strideOf(c, 0.58), GO)); walkBody(P, t, c, GO); add(P, 'head', 0.014 * cos(c.phase * TAU * 2 - 0.6), 0, 0.022 * sin(c.phase * TAU)); } };
const jogArm = { ...SIDE, u: [0.340, -0.910, -0.180], f: [0.080, -0.170, 0.98], h: [0, 0.02, 0.99], p: [-0.97, -0.16, -0.06], fin: [[0.35, 0.36, 0], [0.62, 0.72, 0], [0.68, 0.78, 0], [0.72, 0.78, 0], [0.74, 0.78, 0]].flat() }, JOG = { x: -0.004, yaw: 0.06, sway: 0.010, roll: 0.030, yawP: 0.105, pitch: 0.050, lean: 0.12, a: 0.47, e: 0.16 };
const c_run = { loco: 'run', as: 'run', loop: true, dur: 1, gait: { speed: 4.4, step: 1.28, pow: 0.84 }, expr: { smile: 0.30 }, breathe: 0.3, look: 0.6, keys: [{ t: 0, ...CSTAND, spine: [0.055, 0, 0], chest: [0.000, 0, 0], neck: [-0.02, 0, 0], head: [-0.05, 0, 0], L: jogArm, R: jogArm }],
  extra(P, t, c) { const g = sprintOf(c), G = runSpec(strideOf(c, 1.28), JOG); G.pitch += 0.10 * g; step(P, c, G); runBody(P, t, c, { ...JOG, a: lerp(JOG.a, 0.62, g), low: G.low }, g); } };
const c_brake = halt({ ...CSTAND }, { ...SIDE, ik: 0 }, 0.006, 0.9);
addClips({ c_idle, c_portrait, c_walk, c_walk_held, c_run, c_run_held, c_brake });
