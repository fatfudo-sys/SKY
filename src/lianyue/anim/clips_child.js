// 幼年的基本動作：站、走、跑、展示。尺寸寫法同 clips_men.js（漣月的單位，ik.js 依體格換算）。
// 孩子的樣子：站不住，腳跟一直離地，兩手抓著腰帶，常轉頭；走路步子短、腳步密、手臂甩得開；跑起來膝蓋抬高、身體一顛一顛。
import { addClips, add, set, drift, lerp, sm, hash } from './clips.js';
import { flatten, footPivot, SLOTS } from './ik.js';
import { MSTAND, foot, fingers } from './clips_men.js';
const { sin, cos, PI, min, max, abs, floor } = Math, TAU = PI * 2, wrap1 = (x) => ((x % 1) + 1) % 1;

/** 以孩子身上的位置（靜止座標、公尺）寫手腕目標 → 漣月的單位 */
const K = (0.1752 + 0.1452) / (0.2102 + 0.1652); export const at = (x, y, z) => [0.125 + (x - 0.098) / K, 1.338 + (y - 1.040) / K, -0.020 + (z + 0.018) / K];
const SIDE = { ...MSTAND.L, u: [0.27, -0.95, 0.03], f: [0.16, -0.95, 0.26], h: [0.10, -0.95, 0.28], p: [-0.95, -0.10, 0.22], fin: 'soft', foot: [0.004, 0, 0], fr: [0, 0.10, 0], knee: [0.10, 0, 1] };
export const CSTAND = { ...MSTAND, hip: [0, -0.006, 0], chest: [-0.03, 0, 0], head: [-0.01, 0, 0], L: SIDE, R: SIDE };
const BELT = { ...SIDE, clav: [0.01, 0.05], ik: 1, t: at(0.062, 0.838, 0.142), e: [0.95, -0.25, -0.35], h: [-0.86, -0.18, -0.10], p: [-0.12, -0.30, -0.94], fin: [[0.50, 0.35, 0], [0.95, 1.10, 0], [1.00, 1.15, 0], [1.05, 1.15, 0], [1.05, 1.15, 0]].flat() };
/** 把一個姿勢以權重 w 疊上去（四元數走最短路徑） */
export const overlay = (P, flat, w) => { if (w <= 0) return; for (const [k, o, v] of flat) { let g = 1; if (k.endsWith('.hq')) { let d = 0; for (let i = 0; i < 4; i++) d += P[o + i] * v[i]; g = d < 0 ? -1 : 1; } for (let i = 0; i < v.length; i++) P[o + i] += (v[i] * g - P[o + i]) * w; } };
/** 雙腳一起踮：a 弧度；S 指定單腳 */
const tiptoe = (P, a, sides = ['L', 'R']) => { const [y, z] = footPivot(a); for (const S of sides) { add(P, `${S}.foot`, 0, y, z); add(P, `${S}.fr`, a); add(P, `${S}.toe`, -a * 0.8); } };

/** 小動作：抓後腦、踢石子、踮腳張望、低頭看鞋尖 */
const FID = [
  { hold: 2.2, pose: flatten({ chest: [-0.04, 0.05, -0.03], neck: [0.02, 0.05, 0], head: [0.05, 0.10, 0.12], R: { clav: [0.10, 0.02], ik: 1, t: at(0.080, 1.225, -0.075), e: [0.92, 0.35, 0.05], h: [-0.72, 0.62, -0.30], p: [-0.30, -0.10, 0.95], fin: 'cup' } }), live: (P, x) => { add(P, 'R.t', 0, 0.010 * sin(x * 11), 0.004 * sin(x * 11)); add(P, 'head', 0, 0.02 * sin(x * 11), 0); } },
  { hold: 1.4, pose: flatten({ neck: [0.10, 0.04, 0], head: [0.26, 0.10, 0] }), live: (P, x, w) => { const s = sin(min(1, max(0, (x - 0.3) / 0.9)) * TAU - PI / 2) * 0.5 + 0.5, k = w * s; set(P, 'R.foot', 0.004, 0.020 * k + 0.02 * k * (1 - k), -0.05 * w + 0.17 * k); add(P, 'R.fr', 0.20 * w - 0.45 * k); add(P, 'hip', 0.022 * w, 0, 0); } },
  { hold: 1.8, pose: flatten({ chest: [-0.06, 0, 0], neck: [-0.08, 0, 0], head: [-0.10, 0, 0] }), live: (P, x, w) => { tiptoe(P, 0.62 * w); add(P, 'hip', 0, 0.040 * w, 0.030 * w); add(P, 'neck', 0, 0.16 * sin(x * 1.7) * w, 0); add(P, 'head', 0, 0.38 * sin(x * 1.7) * w, 0); } },
  { hold: 1.6, pose: flatten({ spine: [0.04, 0, 0], neck: [0.14, 0, 0], head: [0.34, 0, 0.04] }), live: (P, x, w) => { for (const [S, e] of [['L', 0], ['R', PI]]) add(P, `${S}.fr`, 0, -0.30 * w * max(0, sin(x * 5 + e)), 0); } },
];
const c_idle = { as: 'idle', loop: true, dur: 24, expr: { smile: 0.22 }, breathe: 0.9, look: 1, keys: [{ t: 0, ...CSTAND, L: BELT, R: BELT }],
  extra(P, t) {
    const n = floor(t / 3.4), u = t - n * 3.4, side = hash(n) < 0.5 ? -1 : 1, prev = hash(n - 1) < 0.5 ? -1 : 1, W = lerp(prev, side, sm(0, 0.8, u)), w = W * 0.75 + 0.25 * drift(t);
    const fn = floor(t / 13), fx = t - fn * 13 - 8, F = FID[[2, 0, 3, 1][((fn % 4) + 4) % 4]], fw = sm(0, 0.7, fx) * (1 - sm(0.7 + F.hold, 1.4 + F.hold, fx)), q = 1 - fw;
    add(P, 'hip', w * 0.018 * q, -0.003 * abs(w), 0); add(P, 'hipR', 0, w * 0.05 * q, w * 0.030 * q); add(P, 'spine', 0, -w * 0.02, -w * 0.030 * q); add(P, 'head', 0, 0, w * 0.030);
    const b = q * sm(0.9, 1.3, u) * (1 - sm(2.0, 2.5, u)) * (hash(n + 21) < 0.6 ? 1 : 0); // 腳跟離地：另一隻腳踮起來晃
    if (b > 0) tiptoe(P, b * (0.34 + 0.08 * sin(t * 6)), [W > 0 ? 'R' : 'L']);
    const g = (hash(n + 60) - 0.5) * 2 * sm(0.5, 0.95, u) * (1 - sm(2.7, 3.3, u)) * q; add(P, 'chest', 0, g * 0.07, 0); add(P, 'neck', 0.01 * drift(t, 2), g * 0.16, 0); add(P, 'head', -0.05 * abs(g) + 0.015 * drift(t, 4), g * 0.30, -g * 0.06); // 東張西望
    for (const S of ['L', 'R']) add(P, `${S}.t`, 0.003 * drift(t, 3), 0.005 * sin(t * 2.1), 0.003 * drift(t, 5)); overlay(P, F.pose, fw); if (fw > 0) F.live(P, fx - 0.4, fw);
  } };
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
void SLOTS; const c_walk = { ...c_walk_held }, c_run = { ...c_run_held };
addClips({ c_idle, c_portrait, c_walk, c_walk_held, c_run, c_run_held });
