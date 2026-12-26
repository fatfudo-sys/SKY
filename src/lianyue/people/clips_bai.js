// 白芷的站姿與小動作。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。扇子的開合、握扇的手指在 people/bai.js。
//   p_bai_idle：側身站著，展開的扇子掩住下半張臉，左手橫在腰前托著右肘；偶爾把扇子放低、收攏，露出似笑非笑的嘴角。
//   p_bai_pet：小動作。抬起左腕，偏頭看小百爬，笑。
import { addClips, add, drift, sm } from '../anim/clips.js';
import { fingers } from '../anim/clips_men.js';
import { WSTAND } from '../anim/clips_women.js';
const FEET = { L: { foot: [-0.004, 0, 0.066], fr: [0, 0.04, 0], toe: 0, knee: [0.02, 0, 1] }, R: { foot: [0.006, 0, -0.050], fr: [0, 0.55, 0], toe: 0, knee: [0.26, 0, 1] } };
const BODY = { turn: -0.52, hip: [-0.022, -0.010, -0.018], hipR: [0.02, 0.02, -0.040], spine: [-0.030, 0.04, 0.034], chest: [-0.040, 0.10, 0.022], neck: [0.05, 0.16, 0.01], head: [0.05, 0.22, -0.05] };
const VEIL = { clav: [0.05, 0.12], ik: 1, t: [-0.010, 1.247, 0.235], e: [0.80, -0.60, 0.02], h: [-0.94, 0.28, 0.16], p: [-0.10, 0.06, -0.99], fin: 'fist' };
const LOW = { clav: [0.00, 0.06], ik: 1, t: [0.120, 1.120, 0.240], e: [0.86, -0.46, -0.10], h: [-0.86, 0.10, 0.40], p: [-0.10, 0.10, -0.99], fin: 'fist' };
export const HOLD = { clav: [-0.02, 0.06], ik: 1, t: [0.030, 1.082, 0.200], e: [0.90, -0.40, -0.14], h: [-0.97, 0.12, 0.18], p: [-0.16, 0.10, -0.97], fin: [[0.10, 0.16, 0], [0.16, 0.22, 0.02], [0.22, 0.28, 0], [0.28, 0.32, -0.01], [0.34, 0.36, -0.03]].flat() };
const L0 = { ...WSTAND.L, ...HOLD, ...FEET.L }, R0 = { ...WSTAND.R, ...VEIL, ...FEET.R };
const p_bai_idle = { as: 'idle', loop: true, dur: 20, expr: { smile: 0.34 }, breathe: 0.9, look: 0.8, keys: [
  { t: 0, ...WSTAND, ...BODY, L: L0, R: R0 }, { t: 5.2, ...BODY, R: { ...VEIL } }, { t: 6.1, head: [0.02, 0.22, 0.07], R: { ...LOW } }, { t: 16.6, head: [0.03, 0.22, 0.06], R: { ...LOW, t: [0.122, 1.114, 0.238] } }, { t: 17.6, ...BODY, R: { ...VEIL } }],
  extra(P, t) { const w = drift(t * 0.55) * 0.7; add(P, 'hip', w * 0.007, 0, 0); add(P, 'spine', 0, 0, -w * 0.008); add(P, 'neck', 0, 0.02 * drift(t, 2), 0); add(P, 'head', 0.010 * drift(t, 4), 0.02 * drift(t, 5), 0.012 * drift(t, 1)); const k = 1 - sm(5.0, 6.0, t) * (1 - sm(16.8, 17.8, t)); add(P, 'R.h', 0, 0.035 * Math.sin(t * 2.4) * k, 0.02 * Math.sin(t * 2.4 + 0.5) * k); fingers(P, t, 'L', 0.9); } };

const CRAWL = { clav: [0.02, 0.10], ik: 1, t: [0.092, 1.300, 0.245], e: [0.82, -0.56, -0.05], h: [-0.70, 0.62, 0.30], p: [-0.30, -0.55, 0.60], fin: 'orchid' };
const p_bai_pet = { dur: 4.4, out: 0.7, look: 0.15, breathe: 0.7, expr: { smile: 0.62 }, keys: [
  { t: 0, ...WSTAND, ...BODY, L: L0, R: R0 }, { t: 0.7, R: { ...LOW } }, { t: 1.1, neck: [0.10, 0.04, 0], head: [0.16, 0.06, 0.10], L: { ...CRAWL }, R: { ...LOW, t: [0.090, 1.080, 0.200] } }, { t: 2.0, L: { ...CRAWL, h: [-0.74, 0.56, 0.36], p: [-0.50, -0.30, 0.72] } }, { t: 3.2, neck: [0.10, 0.04, 0], head: [0.13, 0.10, 0.12], L: { ...CRAWL }, R: { ...LOW, t: [0.090, 1.080, 0.200] } }, { t: 4.4, ...BODY, L: L0, R: R0 }],
  extra(P, t) { fingers(P, t * 1.4, 'L', 1.4); } };
addClips({ p_bai_idle, p_bai_pet });
