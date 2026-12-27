// 長者的站、走、跑、展示與拄杖。背的彎度由體格的 form.stoop 決定（bend），同一組片段給清癯、佝僂各種身型用；頭一定抬回來看前方。
// 站：男長者左手負後、右手垂袖，偶爾抬手捋鬚（有長鬚、山羊鬚的人）；女長者兩手疊在腹前。走：步子短、離地低、兩腳落在兩側，重心換得慢。尺寸寫法同 clips_men.js。
import { addClips, add, set, drift, sm, hash } from './clips.js';
import { flatten } from './ik.js';
import { MSTAND, BACK, foot, fingers } from './clips_men.js';
import { overlay } from './clips_child.js';
const { sin, cos, PI, min, max, floor, abs } = Math, TAU = PI * 2, wrap1 = (x) => ((x % 1) + 1) % 1;
/** 背彎：腰、胸往前，頸探出去、頭抬回來，骨盆略後坐，重心才落在腳上 */
export const bend = (P, c, k = 1) => { const b = (c?.form?.stoop ?? 0.1) * k; add(P, 'spine', b * 0.50, 0, 0); add(P, 'chest', b * 0.75, 0, 0); add(P, 'neck', b * 0.55, 0, 0); add(P, 'head', -b * 1.55, 0, 0); add(P, 'hip', 0, -b * 0.06, -b * 0.16); };
const SIDE = { ...MSTAND.L, clav: [-0.10, 0.04], u: [0.300, -0.945, 0.040], f: [0.170, -0.915, 0.365], h: [0.06, -0.950, 0.30], p: [-0.92, -0.10, -0.36], fin: [[0.28, 0.26, 0.02], [0.36, 0.44, 0.04], [0.44, 0.52, 0.01], [0.52, 0.56, -0.03], [0.58, 0.58, -0.07]].flat(), foot: [0.024, 0, 0], fr: [0, 0.24, 0], knee: [0.18, 0, 1] };
export const ESTAND = { ...MSTAND, hip: [0, -0.016, 0], spine: [0.010, 0, 0], chest: [0.010, 0, 0], neck: [0.105, 0, 0], head: [-0.050, 0, 0], L: SIDE, R: SIDE };
const FOLD = { ...SIDE, clav: [0.02, 0.09], ik: 1, e: [0.90, -0.42, -0.08], p: [-0.10, -0.26, -0.96], fin: [[0.24, 0.20, 0], [0.34, 0.40, 0.02], [0.38, 0.46, 0], [0.42, 0.50, -0.02], [0.46, 0.52, -0.05]].flat() };
const HANDS = { m: { L: { ...BACK, foot: [0.026, 0, -0.012], fr: [0, 0.26, 0], knee: [0.18, 0, 1] }, R: { ...SIDE, foot: [0.030, 0, 0.020] } }, f: { L: { ...FOLD, t: [0.045, 1.070, 0.205], h: [-0.98, -0.14, 0.08], foot: [0.010, 0, 0] }, R: { ...FOLD, t: [0.045, 1.046, 0.182], h: [-0.98, -0.04, 0.10], foot: [0.010, 0, 0.012] } } };
/** 捋鬚：手掌到胸前，順著鬍鬚往下滑 */
const STROKE = flatten({ chest: [0, -0.02, 0], head: [0.05, 0.04, 0.02], R: { clav: [0.02, 0.10], ik: 1, t: [0.050, 1.330, 0.190], e: [0.86, -0.46, 0.10], h: [-0.62, 0.70, 0.02], p: [0.30, 0.10, -0.95], fin: 'cup' } });
const live = (P, t, c, sex) => {
  const q = t * 0.75, w = drift(q * 0.6) * 0.7, n = floor(q / 9), u = q / 9 - n, g = (hash(n + 4) - 0.5) * 2 * sm(0.45, 0.60, u) * (1 - sm(0.80, 0.96, u)); bend(P, c);
  add(P, 'hip', w * 0.010, -0.002 * abs(w), 0); add(P, 'hipR', 0, w * 0.012, w * 0.008); add(P, 'spine', 0, -w * 0.008, -w * 0.010); add(P, 'neck', 0.010 * drift(q, 2), g * 0.09, 0); add(P, 'head', 0.014 * drift(q, 4), g * 0.14, 0.012 * drift(q, 1)); fingers(P, q, 'R', 0.8); fingers(P, q + 2, 'L', 0.6);
  if (sex === 'm' && /h_(long|goat)/.test(c?.form?.face.spec.beard || '')) { const x = t - floor(t / 17) * 17 - 10, k = sm(0, 1.1, x) * (1 - sm(3.6, 4.7, x)); if (k > 0) { overlay(P, STROKE, k); add(P, 'R.t', 0, -0.075 * sm(1.2, 3.0, x) * k, 0.006 * k); } }
};
const idle = (sex, as, still) => ({ as, loop: true, dur: still ? 8 : 24, expr: { smile: 0.06 }, breathe: still ? 0 : 0.9, look: still ? 0 : 1, still, keys: [{ t: 0, ...ESTAND, ...HANDS[sex] }], extra(P, t, c) { if (still) bend(P, c); else live(P, t, c, sex); } });
const portrait = { ...idle('m', 'portrait', true), keys: [{ t: 0, ...ESTAND, L: { ...SIDE, u: [0.42, -0.905, -0.02], f: [0.25, -0.93, 0.23] }, R: { ...SIDE, u: [0.42, -0.905, -0.02], f: [0.25, -0.93, 0.23] } }] };
/** 走與小跑：run 只是走得急，不會離地太高 */
const gait = (sex, as) => { const run = as === 'run', W = { ...SIDE, u: [0.29, -0.94, -0.02], f: [0.17, -0.89, 0.42], ...(run && { f: [0.02, -0.25, 0.97], h: [-0.05, -0.10, 0.99], p: [-0.98, -0.1, -0.1] }) }, H = HANDS[sex];
  return { as, loop: true, dur: 1, gait: run ? { speed: 3.2, step: 0.80, pow: 0.75 } : { speed: 0.95, step: 0.32, pow: 0.72 }, expr: {}, breathe: 0.6, look: 0.7, keys: [{ t: 0, ...ESTAND, L: run ? W : H.L, R: run || sex === 'm' ? W : H.R }],
    extra(P, t, c) {
      const { phase: f, stride: D, k } = c, st = run ? min(0.40, max(0.16, 0.80 / D)) : 0.68, a = f * TAU, o = { D: D * st, st, lift: run ? 0.076 : 0.044, kick: run ? 0.06 : 0, heel: run ? 0.70 : 0.46, strike: run ? 0.02 : 0.13, yaw: 0.17, x: 0.006, z0: run ? -0.02 : -0.026 }, s = sin(a), n = cos(a); bend(P, c, run ? 1.25 : 1.1); foot(P, 'L', f, o); foot(P, 'R', wrap1(f + 0.5), o);
      const y0 = -0.020 - 0.006 * min(1, abs(c.form?.stoop || 0) * 6); set(P, 'hip', s * 0.016, y0 - (run ? 0.018 : 0.008) * cos(a * 2 - 0.35), run ? 0.010 : 0); add(P, 'hipR', 0.02, -n * 0.06 * k, s * 0.026 * k); add(P, 'spine', run ? 0.04 : 0.01, n * 0.03 * k, -s * 0.030 * k); add(P, 'chest', 0.008 * cos(a * 2 + 0.5), n * 0.07 * k, -s * 0.010 * k); add(P, 'neck', 0, -n * 0.03 * k, 0); add(P, 'head', run ? -0.04 : 0, -n * 0.02 * k, s * 0.010);
      for (const [S, e] of [['L', 1], ['R', -1]]) { set(P, `${S}.knee`, 0.10, 0, 1); if (!run && (S === 'L' || sex === 'f')) continue; const q = e * sin(a - 1.8) * k; add(P, `${S}.u`, 0, 0, (run ? 0.30 : 0.20) * q); add(P, `${S}.f`, 0, run ? 0.20 * q : 0, run ? 0 : 0.22 * q); if (!run) add(P, `${S}.h`, 0, 0, 0.24 * e * sin(a - 2.4) * k); fingers(P, t * 3, S, 0.6); }
    } }; };
/** 拄杖：右手扶杖立在身側前方，左手負後；走時杖尾點地後留在原處（avatar.js），手只跟著前後移一半 */
export const CANE = { hold: [0, 0, 0, 1], L: HANDS.m.L, R: { clav: [0, 0.03], ik: 1, t: [0.270, 1.090, 0.170], e: [0.80, -0.60, -0.10] } };
addClips({ e_idle: idle('m', 'idle'), e_idle_f: idle('f', 'idle'), e_portrait: portrait, e_walk: gait('m', 'walk'), e_walk_f: gait('f', 'walk'), e_run: gait('m', 'run'), e_walk_held: gait('m', 'walk'), e_run_held: gait('m', 'run') });
