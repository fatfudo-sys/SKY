// 阿蓮與青梅竹馬（女）的站姿、小動作。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。
//   carry: 1 的片段：阿蓮的壺在左掌上、傘在左臂彎（lian.js 每幀看 rig.carry）；沒寫的片段壺與傘自動收回腰間。
//   p_lian_idle：兩手護著茶壺，頭微微側著聽門外的雨。p_lian_ear：小動作。把一綹頭髮撥到耳後，側耳聽，聽見了人來，笑。
//   p_bondf_idle：一手叉腰、一手按著腰間兩把劍的柄，重心壓一邊，下巴微抬。p_bondf_band：小動作。兩手繞到腦後把頭帶勒緊，甩一下馬尾，咧嘴笑。
import { addClips, add, drift, sm, hash, CLIPS } from '../anim/clips.js';
import { fingers } from '../anim/clips_men.js';
import { WSTAND } from '../anim/clips_women.js';

const F = (a) => a.flat();
/* 阿蓮 */
const LF = { L: { foot: [0.000, 0, -0.022], fr: [0, 0.14, 0], toe: 0, knee: [0.06, 0, 1] }, R: { foot: [0.000, 0, 0.022], fr: [0, 0.18, 0], toe: 0, knee: [0.08, 0, 1] } };
const LB = { hip: [-0.006, -0.008, -0.008], hipR: [0.01, 0.05, -0.012], spine: [0.006, 0.02, 0.012], chest: [-0.012, 0.03, 0.008], neck: [0.080, 0.03, -0.035], head: [0.000, 0.07, -0.085] };
export const PALM = { clav: [-0.02, 0.05], ik: 1, t: [0.066, 1.040, 0.246], e: [0.98, -0.18, -0.10], h: [-0.93, 0.02, 0.36], p: [-0.06, 0.98, 0.16], fin: F([[0.10, 0.10, 0.25], [0.10, 0.12, -0.04], [0.10, 0.12, 0], [0.12, 0.14, 0.04], [0.16, 0.16, 0.08]]) };
export const SIDE = { clav: [-0.01, 0.07], ik: 1, t: [0.092, 1.086, 0.198], e: [0.98, -0.16, -0.10], h: [-0.34, 0.08, 0.94], p: [-0.93, -0.14, -0.33], fin: F([[0.25, 0.30, 0.15], [0.34, 0.34, 0.02], [0.36, 0.38, 0], [0.38, 0.40, -0.02], [0.42, 0.42, -0.04]]) };
const lL = { ...WSTAND.L, ...PALM, ...LF.L }, lR = { ...WSTAND.R, ...SIDE, ...LF.R };
const p_lian_idle = { as: 'idle', loop: true, dur: 20, carry: 1, expr: { smile: 0.20 }, breathe: 0.9, look: 0.8, keys: [{ t: 0, ...WSTAND, ...LB, L: lL, R: lR }],
  extra(P, t) { const w = drift(t * 0.6) * 0.7, n = Math.floor(t / 10), u = t / 10 - n, d = sm(0.10, 0.20, u) * (1 - sm(0.38, 0.48, u)), g = sm(0.55, 0.66, u) * (1 - sm(0.86, 0.96, u)) * (hash(n + 4) < 0.5 ? 1 : 0.6); // d 低頭看壺嘴的熱氣；g 側耳更深
    add(P, 'hip', w * 0.006, -0.001 * Math.abs(w), 0); add(P, 'spine', 0, 0, -w * 0.008); add(P, 'neck', 0.08 * d, 0.06 * g, -0.03 * g); add(P, 'head', 0.10 * d, 0.10 * g - 0.05 * d, -0.06 * g + 0.05 * d + 0.010 * drift(t, 1)); fingers(P, t, 'L', 0.4); fingers(P, t + 3, 'R', 0.6); } };
const TUCK = { clav: [0.10, 0.06], ik: 1, t: [0.150, 1.470, 0.120], e: [0.92, -0.34, 0.10], h: [-0.34, 0.80, -0.50], p: [-0.62, -0.36, -0.70], fin: F([[0.30, 0.30, 0], [0.18, 0.26, 0], [0.30, 0.38, 0], [0.44, 0.50, 0], [0.54, 0.58, 0]]) };
const EAR = { neck: [0.07, -0.05, 0.05], head: [0.02, -0.12, 0.10] };
const p_lian_ear = { dur: 4.6, out: 0.6, carry: 1, look: 0.2, breathe: 0.8, expr: { smile: 0.35 }, keys: [
  { t: 0, ...WSTAND, ...LB, L: lL, R: lR }, { t: 0.70, ...EAR, R: { ...TUCK, t: [0.140, 1.440, 0.175] } }, { t: 1.10, ...EAR, R: { ...TUCK, t: [0.135, 1.480, 0.130] } }, { t: 1.55, ...EAR, R: { ...TUCK, t: [0.158, 1.450, 0.070] } }, { t: 2.00, ...EAR, R: { ...TUCK, t: [0.166, 1.425, 0.058] } }, { t: 3.10, neck: [0.07, -0.06, 0.06], head: [0.00, -0.16, 0.13], R: { ...TUCK, t: [0.168, 1.427, 0.060] } }, { t: 3.75, neck: [0.05, 0, 0], head: [-0.03, 0, -0.04], R: { ...SIDE, t: [0.130, 1.180, 0.200] } }, { t: 4.6, ...LB, L: lL, R: lR }],
  extra(P, t) { fingers(P, t, 'L', 0.4); } };
/** 說話：壺不放下，右手比劃 */
const SAY = { ...SIDE, t: [0.170, 1.120, 0.250], h: [-0.10, 0.52, 0.85], p: [-0.62, 0.62, -0.48], fin: F([[0.12, 0.14, 0.1], [0.10, 0.16, 0], [0.16, 0.24, 0], [0.24, 0.32, 0], [0.30, 0.36, 0]]) };
const p_lian_talk = { ...p_lian_idle, as: 'talk', dur: 8, expr: { smile: 0.40 }, look: 1, minFade: 0.35, keys: [{ t: 0, ...WSTAND, ...LB, head: [0, 0.02, -0.04], L: lL, R: lR }, { t: 1.4, head: [0.02, 0, 0.03], R: SAY }, { t: 2.6, head: [0.05, 0.02, -0.02], R: { ...SAY, t: [0.190, 1.100, 0.255] } }, { t: 3.8, head: [0, 0.02, -0.05], R: SIDE }, { t: 6.4, head: [0.03, -0.02, -0.02], R: SIDE }] };
/** 走：腳步照一般女子，壺端平（上身不晃，手跟著身體走） */
const p_lian_walk = { ...CLIPS.w_walk, carry: 1, keys: [{ t: 0, ...WSTAND, L: { ...WSTAND.L, ...PALM }, R: { ...WSTAND.R, ...SIDE } }], extra(P, t, c) { CLIPS.w_walk.extra(P, t, c); const n = Math.cos(c.phase * Math.PI * 2); add(P, 'chest', 0, -n * 0.10 * c.k, 0); add(P, 'spine', 0, -n * 0.02 * c.k, 0); } };

/* 青梅竹馬（女） */
const BF = { L: { foot: [0.010, 0, 0.050], fr: [0, 0.26, 0], toe: 0, knee: [0.14, 0, 1] }, R: { foot: [0.012, 0, -0.026], fr: [0, 0.30, 0], toe: 0, knee: [0.14, 0, 1] } };
const BB = { hip: [-0.022, -0.012, -0.010], hipR: [0, 0.06, -0.050], spine: [-0.020, 0, 0.036], chest: [-0.058, -0.02, 0.020], neck: [0.04, -0.03, 0], head: [-0.035, -0.04, 0.020] };
const HIP = { clav: [0.02, -0.02], ik: 1, t: [0.176, 1.052, 0.000], e: [0.86, 0.06, -0.50], h: [-0.50, -0.52, 0.70], p: [-0.84, 0.30, -0.42], fin: F([[0.10, 0.10, -0.2], [0.40, 0.60, 0], [0.48, 0.70, 0], [0.54, 0.74, 0], [0.58, 0.74, 0]]) };
const HILT = { clav: [-0.02, -0.02], ik: 1, t: [0.182, 1.000, 0.095], e: [0.80, -0.10, -0.62], h: [-0.42, -0.62, 0.66], p: [-0.86, -0.10, -0.50], fin: 'rest' };
const bL = { ...WSTAND.L, ...HILT, ...BF.L }, bR = { ...WSTAND.R, ...HIP, ...BF.R };
const p_bondf_idle = { as: 'idle', loop: true, dur: 16, scab: true, expr: { smile: 0.30 }, breathe: 1, look: 1, keys: [{ t: 0, ...WSTAND, ...BB, L: bL, R: bR }],
  extra(P, t) { const w = drift(t * 0.9), n = Math.floor(t / 5.3), u = t / 5.3 - n, g = (hash(n + 5) - 0.5) * 2 * sm(0.30, 0.40, u) * (1 - sm(0.76, 0.88, u)), b = sm(0.1, 0.2, u) * (1 - sm(0.34, 0.44, u)) * (n % 2), y = Math.abs(Math.sin(t * 5.2)) * b; // 站不住：腳尖點兩下、東張西望
    add(P, 'hip', w * 0.006, 0.003 * y, 0); add(P, 'hipR', 0, 0, 0.010 * y); add(P, 'chest', 0, g * 0.06, 0); add(P, 'neck', 0, g * 0.14, 0); add(P, 'head', -0.03 * Math.abs(g), g * 0.26, 0.05 * g + 0.014 * drift(t, 1)); fingers(P, t, 'R', 0.7); } };
const KNOT = { clav: [0.22, -0.04], ik: 1, t: [0.082, 1.560, -0.150], e: [0.92, 0.24, 0.30], h: [-0.86, 0.26, -0.44], p: [-0.10, 0.10, 0.99], fin: F([[0.40, 0.30, 0.1], [0.40, 0.55, 0], [0.56, 0.72, 0], [0.64, 0.78, 0], [0.70, 0.80, 0]]) };
const PULL = { ...KNOT, t: [0.150, 1.545, -0.150], h: [-0.70, 0.30, -0.64] }, UPB = { hip: [-0.006, -0.010, 0], hipR: [0, 0.02, -0.012], spine: [-0.05, 0, 0.008], chest: [-0.085, 0, 0.004], neck: [0.12, 0, 0], head: [0.09, 0, 0.02] };
const p_bondf_band = { dur: 4.4, out: 0.6, look: 0.3, breathe: 0.7, expr: { smile: 0.55, joy: 0.35 }, keys: [
  { t: 0, ...WSTAND, ...BB, L: bL, R: bR }, { t: 0.75, ...UPB, L: { ...KNOT, t: [0.140, 1.500, -0.02] }, R: { ...KNOT, t: [0.140, 1.500, -0.02] } }, { t: 1.10, ...UPB, L: KNOT, R: KNOT }, { t: 1.55, ...UPB, L: KNOT, R: KNOT }, { t: 1.80, ...UPB, head: [0.05, 0, 0.02], L: PULL, R: PULL }, { t: 2.20, ...UPB, head: [0.05, 0, 0.02], L: PULL, R: PULL },
  { t: 2.75, ...BB, head: [-0.05, 0.18, 0.08], L: { ...HILT, t: [0.230, 1.120, 0.080] }, R: { ...HIP, t: [0.230, 1.140, 0.060] } }, { t: 3.10, ...BB, head: [-0.06, -0.12, -0.05], L: bL, R: bR }, { t: 4.4, ...BB, L: bL, R: bR }] };
addClips({ p_lian_idle, p_lian_ear, p_lian_talk, p_lian_walk, p_bondf_idle, p_bondf_band });
