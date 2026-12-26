// 阿武與青梅竹馬（男）的站姿與小動作。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。
//   p_awu_idle：左手搭著刀柄、右手鬆鬆垂著、紅繩露在腕上，重心壓一腳；眼睛一直看路，由左到右慢慢掃過去、停一停。
//   p_awu_knot：抬起右腕，左手把紅繩上的結捻一捻，笑一下。
import { addClips, add, drift, sm, hash } from '../anim/clips.js';
import { MSTAND, fingers } from '../anim/clips_men.js';
const S = MSTAND.L, fin = (...f) => f.flat();

const AF = { L: { foot: [0.060, 0, 0.040], fr: [0, 0.42, 0], knee: [0.24, 0, 1] }, R: { foot: [0.030, 0, -0.020], fr: [0, 0.20, 0], knee: [0.08, 0, 1] } };
const AB = { hip: [-0.022, -0.012, 0], hipR: [0, 0.05, -0.030], spine: [0.000, 0, 0.026], chest: [-0.040, -0.04, 0.012], neck: [0.10, 0, 0], head: [-0.03, 0, -0.010] };
const HILT = { ...S, clav: [-0.03, 0.02], ik: 1, t: [0.148, 1.090, 0.182], e: [0.88, -0.10, -0.46], h: [-0.66, -0.22, 0.72], p: [-0.12, -0.95, -0.28], fin: fin([0.50, 0.35, 0.10], [0.72, 0.80, 0.02], [0.78, 0.86, 0], [0.82, 0.88, -0.02], [0.84, 0.88, -0.05]) };
const EASY = { ...MSTAND.R, clav: [-0.02, 0.01], fin: fin([0.35, 0.30, 0.05], [0.45, 0.55, 0], [0.52, 0.62, 0], [0.58, 0.66, 0], [0.62, 0.66, 0]) };
const AL = { ...HILT, ...AF.L }, AR = { ...EASY, ...AF.R };
const p_awu_idle = { as: 'idle', loop: true, dur: 24, expr: { smile: 0.12 }, breathe: 1, look: 0.4, keys: [{ t: 0, ...MSTAND, ...AB, L: AL, R: AR }],
  extra(P, t) { const w = drift(t * 0.5) * 0.7, k = t / 12, n = Math.floor(k), u = k - n, d = n % 2 ? -1 : 1, g = d * (0.5 - 1.0 * sm(0.10, 0.62, u)) * (0.9 + 0.3 * hash(n)), s = Math.min(1, sm(0, 0.10, u) + sm(0.98, 0.9, u)); // 掃過去、停、再掃回來
    add(P, 'hip', w * 0.010, -0.002 * Math.abs(w), 0); add(P, 'spine', 0, 0, -w * 0.010); add(P, 'chest', 0, g * 0.10, 0); add(P, 'neck', 0, g * 0.24, 0); add(P, 'head', -0.015 + 0.010 * drift(t, 4), g * 0.42, 0.012 * drift(t, 1) * s); fingers(P, t, 'L', 1.4); fingers(P, t + 2, 'R', 0.8); } };
const LOOK = { spine: [0.01, 0.02, 0.01], chest: [0.01, -0.04, 0], neck: [0.17, -0.10, 0], head: [0.15, -0.12, -0.04] };
const UP = { clav: [0, 0.05], ik: 1, t: [0.100, 1.205, 0.275], e: [0.86, -0.50, 0.02], h: [-0.86, 0.46, 0.18], p: [-0.30, -0.55, -0.78], fin: fin([0.30, 0.30, 0], [0.55, 0.60, 0], [0.62, 0.66, 0], [0.68, 0.70, 0], [0.70, 0.70, 0]) };
const TWIST = { clav: [0, 0.06], ik: 1, t: [0.058, 1.190, 0.352], e: [0.88, -0.44, 0.10], h: [-0.86, 0.34, -0.10], p: [-0.10, 0.10, -0.99], fin: fin([0.42, 0.30, 0.1], [0.30, 0.34, 0], [0.46, 0.44, 0], [0.66, 0.62, 0], [0.76, 0.70, 0.04]) };
const p_awu_knot = { dur: 4.4, out: 0.7, look: 0.1, breathe: 0.7, expr: { smile: 0.62 }, keys: [
  { t: 0, ...MSTAND, ...AB, L: AL, R: AR }, { t: 0.8, ...LOOK, R: UP, L: { ...HILT } }, { t: 1.4, ...LOOK, R: UP, L: TWIST }, { t: 2.9, ...LOOK, R: UP, L: { ...TWIST, t: [0.066, 1.186, 0.350] } }, { t: 3.6, neck: [0.10, 0, 0], head: [-0.05, 0.06, 0.03], R: { ...UP, t: [0.10, 1.13, 0.25] }, L: { ...HILT } }, { t: 4.4, ...AB, L: AL, R: AR }],
  extra(P, t) { const k = sm(1.4, 1.6, t) * sm(3.0, 2.8, t); add(P, 'L.t', 0.004 * Math.sin(t * 9) * k, 0.004 * Math.cos(t * 9) * k, 0); add(P, 'L.h', 0, 0.12 * Math.sin(t * 9) * k, 0); } };
/* 青梅竹馬（男） */
const FOLD = { L: { ...S, clav: [0.02, 0.10], ik: 1, t: [-0.030, 1.150, 0.222], e: [0.96, -0.24, 0.10], h: [-0.94, 0.20, -0.18], p: [-0.12, -0.10, -0.98], fin: 'rest', foot: [0.036, 0, 0.034], fr: [0, 0.34, 0], knee: [0.16, 0, 1] }, R: { ...S, clav: [0.02, 0.10], ik: 1, t: [-0.005, 1.200, 0.178], e: [0.96, -0.26, 0.05], h: [-0.93, 0.10, -0.30], p: [-0.25, -0.15, -0.95], fin: 'rest', foot: [0.026, 0, -0.030] } };
const COOL = { hip: [0.016, -0.010, 0], hipR: [0, 0.10, 0.026], spine: [0, 0, -0.022], chest: [-0.055, 0.05, -0.010], neck: [0.08, 0.02, 0], head: [-0.07, 0.10, 0.045] };
const p_bond_idle = { as: 'idle', loop: true, dur: 24, breathe: 1, look: 0.6, expr: { smile: 0.10 }, keys: [{ t: 0, ...MSTAND, ...COOL, ...FOLD }],
  extra(P, t) { const w = drift(t * 0.5) * 0.7, k = t / 8, n = Math.floor(k), u = k - n, s = sm(0.30, 0.44, u) * sm(0.86, 0.72, u) * (0.6 + 0.5 * hash(n)); add(P, 'hip', w * 0.008, -0.002 * Math.abs(w), 0); add(P, 'spine', 0, 0, -w * 0.010); add(P, 'neck', 0, -0.10 * s, 0); add(P, 'head', 0.02 * s, -0.22 * s, -0.05 * s); // 隔一會兒偷看你一眼，又轉回去裝沒事
    const tap = sm(0.45, 0.5, u) * sm(0.72, 0.66, u); add(P, 'R.foot', 0, 0.006 * tap * Math.max(0, Math.sin(t * 7)), 0); fingers(P, t, 'L', 0.6); fingers(P, t + 1, 'R', 0.6); } };
const EAR = { clav: [0.02, 0.10], ik: 1, t: [0.150, 1.440, 0.070], e: [0.80, -0.55, -0.24], h: [-0.30, 0.90, -0.30], p: [-0.86, -0.18, 0.30], fin: fin([0.40, 0.30, 0.1], [0.20, 0.30, 0.03], [0.42, 0.50, 0], [0.70, 0.72, 0], [0.80, 0.78, 0]) };
const SHY = { spine: [0.01, 0.03, -0.01], chest: [-0.01, 0.10, 0], neck: [0.12, 0.16, 0.02], head: [0.07, 0.24, 0.06] };
const p_bond_ear = { dur: 4.6, out: 0.7, look: 0, breathe: 0.7, expr: { smile: 0.35, shy: 1 }, keys: [{ t: 0, ...MSTAND, ...COOL, ...FOLD }, { t: 0.9, ...SHY, L: { ...FOLD.L }, R: EAR }, { t: 2.9, ...SHY, head: [0.08, 0.20, 0.07], L: FOLD.L, R: EAR }, { t: 4.6, ...COOL, ...FOLD }],
  extra(P, t) { const k = sm(0.9, 1.1, t) * sm(2.9, 2.7, t); add(P, 'R.t', 0.003 * Math.sin(t * 11) * k, 0.007 * Math.sin(t * 11) * k, 0); } };
addClips({ p_awu_idle, p_awu_knot, p_bond_idle, p_bond_ear });
