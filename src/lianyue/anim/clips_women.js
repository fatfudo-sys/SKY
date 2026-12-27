// 女性（漣月以外）的站、走、跑、展示。由她的姿態收斂而來：保留輕、直、收的重心，去掉蘭花指、三七步與大擺胯；步子落在兩側，不走一直線。
// 尺寸用漣月的單位書寫，ik.js 依體格換算；每個動作從完整的 WSTAND 起筆。
import { addClips, add, set, lerp, sm } from './clips.js';
import { MSTAND, foot, fingers, halt } from './clips_men.js';
import { flatten } from './ik.js';
import { step, walkSpec, runSpec, walkBody, runBody, sprintOf, strideOf } from './gait.js';
import { stand } from './stand.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, wrap1 = (x) => ((x % 1) + 1) % 1, calm = (c) => (c?.form?.stage === 'adult' ? 0.8 : 1);
const REST = [[0.20, 0.18, 0.02], [0.18, 0.24, 0.05], [0.24, 0.32, 0.01], [0.30, 0.36, -0.03], [0.34, 0.38, -0.07]].flat();
const SIDE = { ...MSTAND.L, clav: [-0.10, -0.01], u: [0.335, -0.935, -0.050], f: [0.170, -0.945, 0.255], h: [0.02, -0.965, 0.235], p: [-0.95, -0.08, -0.24], fin: REST, foot: [0.006, 0, 0], fr: [0, 0.13, 0], knee: [0.08, 0, 1] };
export const WSTAND = { ...MSTAND, hip: [0, -0.006, 0], spine: [-0.004, 0, 0], chest: [-0.030, 0, 0], neck: [0.085, 0, 0], head: [-0.035, 0, 0], L: SIDE, R: SIDE };
const LEGS = { L: { foot: [0.004, 0, -0.016], fr: [0, 0.16, 0], knee: [0.08, 0, 1] }, R: { foot: [0.010, 0, 0.026], fr: [0, 0.24, 0], knee: [0.12, 0, 1] } };
/** 成年：左手虛收在腰封前，右手垂袖 */
const FRONT = { ...SIDE, clav: [-0.03, 0.05], ik: 1, t: [0.052, 1.062, 0.190], e: [0.88, -0.44, -0.12], h: [-0.93, 0.02, 0.30], p: [-0.24, -0.26, -0.93], fin: [[0.24, 0.20, 0], [0.30, 0.36, 0.02], [0.36, 0.42, 0], [0.42, 0.46, -0.02], [0.46, 0.48, -0.05]].flat() };
const both = flatten({ L: FRONT, R: { ...FRONT, t: [0.040, 1.040, 0.168], h: [-0.94, -0.06, 0.30] } });
const GEST = [
  { hold: 1.5, in: 1.2, arc: ['R.t', 0.030, 0, 0.060], pose: flatten({ chest: [-0.025, -0.02, 0.015], neck: [0.085, -0.04, 0.02], head: [0.03, -0.08, 0.07], R: { ...SIDE, clav: [0.03, 0.07], ik: 1, t: [0.118, 1.405, 0.105], e: [0.80, -0.58, 0.05], h: [-0.40, 0.90, -0.16], p: [-0.74, -0.24, -0.62], fin: 'soft' } }), live: (P, x, w) => add(P, 'R.t', 0, -0.050 * sm(1.3, 2.8, x) * w, 0.010 * sm(1.3, 2.8, x) * w) },
  { hold: 2.4, in: 1.2, pose: flatten({ chest: [-0.02, 0.04, 0], neck: [0.13, 0.06, 0], head: [0.07, 0.13, -0.03], L: { ...SIDE, clav: [0, 0.06], u: [0.340, -0.890, 0.230], f: [0.060, -0.020, 0.99], h: [-0.04, 0.10, 0.99], p: [-0.35, 0.93, -0.05], fin: 'cup' } }), live: (P, x, w) => add(P, 'L.f', 0, 0.03 * sin(x * 1.2) * w, 0) },
  { hold: 0.9, in: 1.5, pose: flatten({ chest: [-0.070, 0, 0], neck: [0.07, 0, 0], head: [-0.07, 0, 0], L: { ...SIDE, clav: [0.01, -0.06] }, R: { ...SIDE, clav: [0.01, -0.06] } }) },
];
/** 站：兩腳併近，重心在一腿、另一膝放鬆，換腿不等距；手垂在裙側，過一陣子收到腰前；偶爾看一眼、攏一下鬢髮 */
const LADY = { x: 0.002, z: [0.000, 0.075], yaw: [0.12, 0.34], heel: [0.30, 0.24], step: 0.026, shift: 0.62, roll: 0.056, turn: 0.045, ks: 0.070, kf: 0.20, hz: 0.002, T: [11.5, 7.5], tilt: 0.22, look: 0.54, first: 1, fidT: 40, poseT: 30, fid: GEST, poses: [null, both, null, flatten({ L: FRONT })] }, MATRON = { ...LADY, slow: 1.15, T: [13.5, 8], look: 0.46, first: -1, poses: [null, flatten({ L: SIDE, R: SIDE }), both] };
const w_idle = { loco: 'idle', as: 'idle', loop: true, dur: 24, expr: { smile: 0.10 }, breathe: 1, look: 1, keys: [{ t: 0, ...WSTAND, spine: [-0.006, 0, 0], L: SIDE, R: SIDE }], extra: (P, t, c) => stand(P, t, c, LADY) };
const w_idle_lady = { ...w_idle, keys: [{ ...w_idle.keys[0], L: FRONT }], extra: (P, t, c) => stand(P, t, c, MATRON) };
const w_portrait = { as: 'portrait', loop: true, dur: 8, expr: { smile: 0.08 }, breathe: 0, look: 0, still: true, keys: [{ ...w_idle.keys[0], hip: [0, -0.008, 0], hipR: [0, 0, 0], spine: [-0.006, 0, 0], L: { ...SIDE, foot: [0.004, 0, 0], fr: [0, 0.16, 0] }, R: { ...SIDE, foot: [0.004, 0, 0], fr: [0, 0.16, 0] } }] };
const WALKARM = { ...SIDE, u: [0.265, -0.955, -0.07], f: [0.150, -0.930, 0.330], h: [0.03, -0.945, 0.32] };
/** 走：步幅比男性小、步頻高一點；腳印兩條線之間留一掌寬，髖只微轉 */
const w_walk_held = { as: 'walk', loop: true, dur: 1, gait: { speed: 1.35, step: 0.49, pow: 0.70 }, expr: { smile: 0.14 }, breathe: 0.5, look: 0.8, keys: [{ t: 0, ...WSTAND, L: WALKARM, R: WALKARM }],
  extra(P, t, { phase: f, stride: D, k, form }) {
    const st = 0.62, c = f * TAU, m = calm({ form }), o = { D: D * st, st, lift: 0.042, heel: 0.72, strike: 0.22, yaw: 0.05, x: -0.018, z0: 0.012 }; foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o); const s = sin(c), n = cos(c);
    set(P, 'hip', s * 0.011, -0.018 - 0.013 * cos(c * 2 - 0.35), 0.014); set(P, 'hipR', 0.02, -n * 0.11 * k, s * 0.040 * k); add(P, 'spine', 0.004, n * 0.06 * k, -s * 0.030 * k);
    add(P, 'chest', 0.008 * cos(c * 2 + 0.5), n * 0.12 * k * m, -s * 0.012 * k); add(P, 'neck', 0, -n * 0.04 * k, 0); add(P, 'head', 0.007 * cos(c * 2 - 0.4), -n * 0.04 * k, s * 0.008);
    for (const [S, e] of [['L', 1], ['R', -1]]) { const a = e * sin(c - 1.72) * k * m, b = e * sin(c - 2.15) * k * m, d = e * sin(c - 2.55) * k * m; add(P, `${S}.u`, 0.01, 0, -0.02 + 0.32 * a); add(P, `${S}.f`, -0.02 * max(0, b), 0.03 * max(0, b), 0.06 + 0.36 * b); add(P, `${S}.h`, 0, 0, 0.05 + 0.42 * d); fingers(P, t * 4, S, 0.8); set(P, `${S}.knee`, 0.03, 0, 1); }
  } };
const RUNARM = { ...SIDE, u: [0.24, -0.90, -0.20], f: [-0.06, 0.04, 0.99], h: [-0.10, 0.12, 0.98], p: [-0.98, -0.08, -0.12], fin: [[0.30, 0.35, 0], [0.55, 0.65, 0], [0.62, 0.72, 0], [0.68, 0.74, 0], [0.70, 0.75, 0]].flat() };
const w_run_held = { as: 'run', loop: true, dur: 1, gait: { speed: 4.4, step: 1.42, pow: 0.84 }, expr: {}, breathe: 0.3, look: 0.5, keys: [{ t: 0, ...WSTAND, spine: [0.09, 0, 0], chest: [0.01, 0, 0], neck: [-0.09, 0, 0], head: [-0.11, 0, 0], L: RUNARM, R: RUNARM }],
  extra(P, t, { phase: f, stride: D, k, r = 1 }) {
    const g = sm(0.75, 1.75, r), st = min(0.30, max(0.115, lerp(0.76, 0.80, g) / D)), c = f * TAU, o = { D: D * st, st, lift: lerp(0.10, 0.17, g), kick: lerp(0.13, 0.21, g), heel: lerp(0.75, 0.90, g), strike: lerp(-0.02, -0.14, g), yaw: 0.03, x: -0.026, z0: lerp(-0.03, -0.08, g) }; foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o);
    const p = c - st * PI, s = cos(p), n = cos(c), b = cos(2 * p); set(P, 'hip', s * 0.008, lerp(-0.032, -0.028, g) - lerp(0.028, 0.052, g) * b, 0.03); set(P, 'hipR', lerp(0.09, 0.18, g), -n * 0.14 * k, s * 0.028);
    add(P, 'spine', 0.02 * b, n * 0.08 * k, 0); add(P, 'chest', 0.02 * cos(2 * p - 0.6), n * 0.15 * k, 0); add(P, 'neck', -lerp(0, 0.05, g) - 0.02 * b, -n * 0.05, 0); add(P, 'head', -lerp(0, 0.05, g) - 0.02 * cos(2 * p - 0.8), -n * 0.05, 0);
    for (const [S, e] of [['L', 1], ['R', -1]]) { const a = e * sin(c - 1.7), q = e * sin(c - 2.0); add(P, `${S}.u`, 0, 0.10 * a * a, 0.54 * a); add(P, `${S}.f`, -0.08 * max(0, q), 0.38 * q, 0); add(P, `${S}.h`, -0.08 * max(0, q), 0.42 * q, 0); set(P, `${S}.knee`, 0.03, 0, 1); }
  } };
/** 走、慢跑（空手）：步子比男子收，骨盆只微轉微傾，手臂貼近身側輕擺 */
const swingArm = { ...SIDE, u: [0.310, -0.945, -0.060], f: [0.180, -0.930, 0.260], h: [0.06, -0.955, 0.25] }, GO = { x: -0.018, yaw: 0.06, sway: 0.017, roll: 0.036, yawP: 0.072, pitch: 0.02, a: 0.235, e: 0.14 };
const w_walk = { loco: 'walk', as: 'walk', loop: true, dur: 1, gait: { speed: 1.35, step: 0.65, pow: 0.58 }, expr: { smile: 0.14 }, breathe: 0.5, look: 0.8, keys: [{ t: 0, ...WSTAND, L: swingArm, R: swingArm }], extra(P, t, c) { const W = calm(c) < 1 ? { ...GO, a: 0.215 } : GO; step(P, c, walkSpec(strideOf(c, 0.62), W)); walkBody(P, t, c, W); } };
const jogArm = { ...SIDE, clav: [-0.07, -0.02], u: [0.265, -0.940, -0.180], f: [0.050, -0.230, 0.970], h: [-0.02, -0.05, 0.99], p: [-0.97, -0.18, -0.08], fin: [[0.30, 0.32, 0], [0.48, 0.56, 0], [0.54, 0.62, 0], [0.60, 0.66, 0], [0.62, 0.67, 0]].flat() }, JOG = { x: -0.024, yaw: 0.04, sway: 0.010, roll: 0.031, yawP: 0.105, pitch: 0.055, lean: 0.12, a: 0.38, e: 0.13 };
const w_run = { loco: 'run', as: 'run', loop: true, dur: 1, gait: { speed: 4.4, step: 1.35, pow: 0.86 }, expr: {}, breathe: 0.3, look: 0.5, keys: [{ t: 0, ...WSTAND, spine: [0.060, 0, 0], chest: [0.000, 0, 0], neck: [0.030, 0, 0], head: [-0.085, 0, 0], L: jogArm, R: jogArm }],
  extra(P, t, c) { const g = sprintOf(c), G = runSpec(strideOf(c, 1.35), JOG); G.pitch += 0.10 * g; step(P, c, G); runBody(P, t, c, { ...JOG, a: lerp(JOG.a, 0.50, g), low: G.low }, g); } };
const w_brake = halt({ ...WSTAND }, SIDE, 0.002, 0.9);
addClips({ w_idle, w_idle_lady, w_portrait, w_walk, w_walk_held, w_run, w_run_held, w_brake });
