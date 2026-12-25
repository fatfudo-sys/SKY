// 男性的基本動作：站、走、跑、展示。尺寸一律用漣月的單位書寫（ik.js 依體格換算），as＝對外的動作名稱。
// 每個動作都從完整的 MSTAND 起筆：evaluate() 會先鋪漣月的 BASE（三七步、蘭花指），沒蓋掉的欄位會留下她的姿態。
import { addClips, add, set, drift, lerp, sm, clamp01, hash } from './clips.js';
import { footPivot, TILT } from './ik.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, wrap1 = (x) => ((x % 1) + 1) % 1;

const SIDE = { clav: [-0.09, 0], u: [0.225, -0.970, -0.06], f: [0.13, -0.900, 0.415], h: [-0.02, -0.930, 0.37], p: [-0.95, -0.12, -0.28], ik: 0, t: [0.2, 1.0, 0.05], e: [0.9, -0.3, -0.2], fin: 'rest', foot: [0.020, 0, 0], fr: [0, 0.17, 0], toe: 0, knee: [0.12, 0, 1] };
export const MSTAND = { hold: [0, 0, 0, 0], tilt: TILT, turn: 0, hip: [0, -0.008, 0], hipR: [0, 0, 0], spine: [0.005, 0, 0], chest: [-0.005, 0, 0], neck: [0.11, 0, 0], head: [-0.05, 0, 0], L: SIDE, R: SIDE };

/** 年紀越長動作越收、越慢 */
const calm = (c) => (c.form?.stage === 'adult' ? 0.8 : 1);
/** 步態中的一隻腳（算法同 clips.js 的 foot）：φ 0＝腳跟著地；站立期與地面同速，不打滑 */
export function foot(P, S, ph, { D, st, lift, heel, strike, kick = 0, x = 0, yaw = 0.1, z0 = 0 }) {
  let y = 0, z, a = 0;
  if (ph < st) { const s = ph / st; z = (0.5 - s) * D; a = s < 0.16 ? -strike * (1 - sm(0, 0.16, s)) : heel * Math.pow(sm(0.52, 1.08, s), 1.25); } else {
    const s = (ph - st) / (1 - st), v = -D / st * (1 - st), s2 = s * s, s3 = s2 * s; z = (2 * s3 - 3 * s2 + 1) * -0.5 * D + (s3 - 2 * s2 + s) * v * 0.55 + (3 * s2 - 2 * s3) * 0.5 * D + (s3 - s2) * v * 0.55;
    y = lift * Math.pow(sin(PI * Math.pow(s, 0.82)), 1.4) + kick * Math.pow(sin(PI * clamp01(s * 1.35)), 2); const h1 = heel * Math.pow(sm(0.52, 1.08, 1), 1.25); a = lerp(h1 + (kick ? 0.55 : 0.12) * sin(PI * min(1, s * 1.6)), -strike, sm(0.12, 0.92, s));
  }
  const [dy, dz] = footPivot(a); set(P, `${S}.foot`, x, y + dy, z + dz + z0); set(P, `${S}.fr`, a, yaw, 0); set(P, `${S}.toe`, ph < st && a > 0 ? -a * 0.75 : -max(0, a) * 0.25 * (1 - sm(st, 1, ph)));
}
/** 指尖極輕的活動 */
export const fingers = (P, t, S, k = 1) => { for (let i = 1; i < 5; i++) add(P, `${S}.fin`, ...Array(i * 3).fill(0), sin(t * 0.8 - i * 0.4) * 0.025 * k, sin(t * 0.8 - i * 0.4 - 0.3) * 0.02 * k); };

/** 負手：手背貼著腰後，掌心略朝上（前臂的扭轉不到極限，袖子才不會在肘彎擰成一條）。HOLD：另一手屈在腰前，掌心朝身、手腕放鬆，廣袖順著前臂垂下 */
export const BACK = { ...SIDE, clav: [-0.10, -0.07], ik: 1, t: [0.050, 1.075, -0.135], e: [0.78, -0.42, -0.45], h: [-0.95, -0.12, -0.02], p: [0.02, 0.62, -0.78], fin: [[0.62, 0.55, 0.30], [0.30, 0.42, 0.05], [0.40, 0.50, 0.01], [0.48, 0.52, -0.04], [0.54, 0.52, -0.10]].flat() }, HOLD = { ...SIDE, clav: [-0.09, 0.05], ik: 1, t: [0.080, 1.105, 0.200], e: [0.55, -0.80, -0.22], h: [-0.90, -0.30, 0.30], p: [-0.24, -0.10, -0.95], fin: [[0.34, 0.36, 0.02], [0.42, 0.50, 0.05], [0.56, 0.60, 0.01], [0.68, 0.66, -0.04], [0.78, 0.68, -0.10]].flat() };
/** 垂袖：肘略屈，手放在腰側前方、指尖鬆鬆朝下，廣袖順著前臂整片垂下 */
const HANG = { ...HOLD, clav: [-0.10, 0.02], t: [0.225, 1.030, 0.150], e: [0.66, -0.66, -0.36], h: [-0.02, -0.80, 0.60], p: [-0.86, -0.28, -0.42], fin: [[0.24, 0.26, 0.04], [0.26, 0.30, 0.04], [0.36, 0.40, 0.01], [0.46, 0.46, -0.03], [0.54, 0.50, -0.08]].flat() };
/** 三七步：重心在左腿、右膝微屈外開，髖與肩反向微斜，頸項立直 */
export const POISE = { hip: [0.020, -0.013, 0], hipR: [0, 0.07, 0.042], spine: [0.005, 0, -0.040], chest: [-0.012, -0.06, -0.020], head: [-0.05, 0, 0.012] }, LEGS = { L: { foot: [0.006, 0, -0.014], fr: [0, 0.10, 0], knee: [0.08, 0, 1] }, R: { foot: [0.034, 0, 0.046], fr: [0, 0.38, 0], knee: [0.24, 0, 1] } };
/** 垂臂：上臂離身約 25 度、肘微屈，手在大腿外側鬆握；肩甲、護臂、裙甲之間都留得出空隙 */
const DOWN = { ...SIDE, clav: [-0.12, -0.04], u: [0.400, -0.905, -0.085], f: [0.235, -0.925, 0.265], h: [0.10, -0.965, 0.205], p: [-0.90, -0.12, -0.40], fin: [[0.26, 0.24, 0.02], [0.34, 0.40, 0.04], [0.42, 0.48, 0.01], [0.50, 0.52, -0.03], [0.56, 0.54, -0.07]].flat() };
/** 挺立：兩腳與肩同寬、腳尖微開，重心略偏左腿，胸口打開、頸項立直 */
const TALL = { hip: [0.008, -0.010, 0], hipR: [0, 0.03, 0.014], spine: [-0.010, 0, -0.012], chest: [-0.040, -0.02, -0.004], neck: [0.105, 0, 0], head: [-0.045, 0, 0.002] }, STANCE = { L: { foot: [0.032, 0, -0.010], fr: [0, 0.20, 0], knee: [0.12, 0, 1] }, R: { foot: [0.044, 0, 0.026], fr: [0, 0.34, 0], knee: [0.20, 0, 1] } };
/** 站：青年挺立垂臂；成年同一站姿更沉，左手虛按腰側。原本的負手、屈臂仍在 IDLES 可換。呼吸在胸，不在腰；約每 10 秒把重心移一點點，偶爾轉頭看一眼 */
const m_idle = { as: 'idle', loop: true, dur: 24, expr: {}, breathe: 1, look: 1,
  keys: [{ t: 0, ...MSTAND, ...TALL, L: { ...DOWN, ...STANCE.L }, R: { ...DOWN, ...STANCE.R } }],
  extra(P, t, c) {
    const k = calm(c), q = t * (k < 1 ? 0.9 : 1), w = drift(q * 0.62) * 0.75, n = Math.floor(q / 9), u = q / 9 - n, g = (hash(n) - 0.5) * 2 * sm(0.45, 0.58, u) * (1 - sm(0.82, 0.96, u));
    add(P, 'hip', w * 0.015 * k, -0.002 * Math.abs(w), 0); add(P, 'hipR', 0, w * 0.018 * k, w * 0.012 * k); add(P, 'spine', 0, -w * 0.010, -w * 0.016 * k); add(P, 'chest', 0, g * 0.04 * k, -w * 0.006);
    add(P, 'neck', 0.01 * drift(q, 2), g * 0.10 * k, 0); add(P, 'head', 0.012 * drift(q, 4) - 0.03 * Math.abs(g), g * 0.17 * k, 0.012 * drift(q, 1));
    for (const [S, e] of [['L', 3], ['R', 8]]) { add(P, `${S}.u`, 0.010 * drift(q, e), 0, 0.012 * drift(q, e + 1)); add(P, `${S}.f`, 0, 0, 0.018 * drift(q, e + 2)); add(P, `${S}.h`, 0, 0, 0.03 * drift(q, e + 3)); } fingers(P, q, 'L'); fingers(P, q + 2, 'R', 0.7);
  } };
const m_idle_lord = { ...m_idle, keys: [{ ...m_idle.keys[0], neck: [0.095, 0, 0], L: { ...DOWN, u: [0.430, -0.890, -0.120], f: [0.150, -0.900, 0.400], ...STANCE.L }, R: { ...DOWN, ...STANCE.R } }] };
/** 展示：正面靜立，兩手自然垂下 */
const m_portrait = { as: 'portrait', loop: true, dur: 8, expr: {}, breathe: 0, look: 0, still: true, keys: [{ t: 0, ...MSTAND, ...TALL, hipR: [0, 0, 0], hip: [0, -0.010, 0], L: { ...DOWN, u: [0.470, -0.880, -0.070], f: [0.330, -0.905, 0.200], ...STANCE.L, foot: [0.036, 0, 0], fr: [0, 0.24, 0] }, R: { ...DOWN, u: [0.470, -0.880, -0.070], f: [0.330, -0.905, 0.200], ...STANCE.R, foot: [0.036, 0, 0], fr: [0, 0.24, 0] } }] };

const WALKARM = { ...SIDE, u: [0.330, -0.930, -0.08], f: [0.190, -0.900, 0.390], h: [0.04, -0.930, 0.36] };
/** 走：腳步落在身體兩側而非一直線，髖幾乎不擺，肩臂自然反擺 */
const m_walk = { as: 'walk', loop: true, dur: 1, gait: { speed: 1.35, step: 0.50, pow: 0.72 }, expr: { smile: 0.10 }, breathe: 0.5, look: 0.8, keys: [{ t: 0, ...MSTAND, L: WALKARM, R: WALKARM }],
  extra(P, t, { phase: f, stride: D, k, form }) {
    const st = 0.62, c = f * TAU, m = calm({ form }), o = { D: D * st, st, lift: 0.045, heel: 0.70, strike: 0.24, yaw: 0.13, x: 0.004, z0: 0.012 }; foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o); const s = sin(c), n = cos(c);
    set(P, 'hip', s * 0.011, -0.020 - 0.014 * cos(c * 2 - 0.35), 0.016); set(P, 'hipR', 0.03, -n * 0.09 * k, s * 0.028 * k); add(P, 'spine', 0.01, n * 0.05 * k, -s * 0.020 * k);
    add(P, 'chest', 0.010 * cos(c * 2 + 0.5), n * 0.13 * k * m, -s * 0.012 * k); add(P, 'neck', 0, -n * 0.045 * k, 0); add(P, 'head', 0.008 * cos(c * 2 - 0.4), -n * 0.045 * k, 0);
    for (const [S, e] of [['L', 1], ['R', -1]]) { const a = e * sin(c - 1.72) * k * m, b = e * sin(c - 2.15) * k * m, d = e * sin(c - 2.55) * k * m; add(P, `${S}.u`, 0.01, 0, -0.03 + 0.36 * a); add(P, `${S}.f`, -0.03 * max(0, b), 0.04 * max(0, b), 0.10 + 0.40 * b); add(P, `${S}.h`, 0, 0, 0.08 + 0.40 * d); fingers(P, t * 4, S, 0.6); set(P, `${S}.knee`, 0.05, 0, 1); }
  } };
const RUNARM = { ...SIDE, u: [0.24, -0.90, -0.22], f: [-0.10, -0.02, 0.98], h: [-0.14, 0.06, 0.98], p: [-0.98, -0.10, -0.12], fin: [[0.35, 0.4, 0], [0.7, 0.8, 0], [0.75, 0.85, 0], [0.8, 0.85, 0], [0.8, 0.85, 0]].flat() };
/** 跑：上身前傾，手肘約成直角前後擺動 */
const m_run = { as: 'run', loop: true, dur: 1, gait: { speed: 4.4, step: 1.45, pow: 0.84 }, expr: {}, breathe: 0.3, look: 0.5,
  keys: [{ t: 0, ...MSTAND, spine: [0.10, 0, 0], chest: [0.02, 0, 0], neck: [-0.10, 0, 0], head: [-0.12, 0, 0], L: RUNARM, R: RUNARM }],
  extra(P, t, { phase: f, stride: D, k, r = 1 }) {
    const g = sm(0.75, 1.75, r), st = min(0.30, max(0.115, lerp(0.76, 0.80, g) / D)), c = f * TAU, o = { D: D * st, st, lift: lerp(0.10, 0.17, g), kick: lerp(0.12, 0.20, g), heel: lerp(0.75, 0.90, g), strike: lerp(-0.02, -0.14, g), yaw: 0.06, x: -0.012, z0: lerp(-0.03, -0.08, g) }; foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o);
    const p = c - st * PI, s = cos(p), n = cos(c), b = cos(2 * p); set(P, 'hip', s * 0.008, lerp(-0.034, -0.030, g) - lerp(0.030, 0.056, g) * b, 0.03); set(P, 'hipR', lerp(0.10, 0.20, g), -n * 0.13 * k, s * 0.02);
    add(P, 'spine', 0.02 * b, n * 0.08 * k, 0); add(P, 'chest', 0.02 * cos(2 * p - 0.6), n * 0.17 * k, 0); add(P, 'neck', -lerp(0, 0.05, g) - 0.02 * b, -n * 0.06, 0); add(P, 'head', -lerp(0, 0.05, g) - 0.02 * cos(2 * p - 0.8), -n * 0.06, 0);
    for (const [S, e] of [['L', 1], ['R', -1]]) { const a = e * sin(c - 1.7), q = e * sin(c - 2.0); add(P, `${S}.u`, 0, 0.12 * a * a, 0.62 * a); add(P, `${S}.f`, -0.10 * max(0, q), 0.42 * q, 0); add(P, `${S}.h`, -0.10 * max(0, q), 0.46 * q, 0); set(P, `${S}.knee`, 0.04, 0, 1); }
  } };
addClips({ m_idle, m_idle_lord, m_portrait, m_walk, m_run });
