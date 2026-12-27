// 墨長老與雲嵐真人的站姿與小動作。
//   p_mo_idle（空手與拄筆共用）：陣筆立在正前方，兩手疊壓在筆桿上，下巴收著、從眉下抬眼。p_mo_tap：小動作。提筆在地上點三下，再緩緩抬頭。
//   p_yunlan_idle：彎腰看著地，左手攏著右袖，食指在空中畫；隔一陣才想起來似的直起身，那時才像掌門。p_yunlan_draw：小動作。抬手在面前畫一朵雲，指尖留下一筆會淡的墨（carry 3）。
import { addClips, add, drift, sm } from '../anim/clips.js';
import { hilt } from '../anim/ik.js';
import { fingers } from '../anim/clips_men.js';
import { ESTAND, bend } from '../anim/clips_elder.js';
import { FEAR } from './clips_fear.js';
import { K } from '../anim/clips_react.js';
const F = (a) => a.flat(), { sin, cos, PI, floor } = Math, S = ESTAND.L, FIST = F([[0.40, 0.44, 0.05], [0.72, 0.86, 0], [0.76, 0.90, 0], [0.80, 0.90, 0], [0.82, 0.88, 0]]);
const wide = (x) => [{ foot: [x, 0, 0.010], fr: [0, 0.28, 0], toe: 0, knee: [0.18, 0, 1] }, { foot: [x, 0, -0.012], fr: [0, 0.30, 0], toe: 0, knee: [0.20, 0, 1] }], [ML, MR] = wide(0.030);
const mR = { ...S, clav: [0.02, 0.10], ik: 1, t: [0.020, 1.105, 0.285], e: [0.90, -0.42, -0.06], ...hilt([0, 1, -0.05], [-0.10, 0.05, 1]), fin: 'fist', ...MR }, mL = { ...S, clav: [0.02, 0.12], ik: 1, t: [0.060, 1.195, 0.262], e: [0.90, -0.42, -0.06], h: [-0.86, 0.10, 0.36], p: [-0.10, -0.92, -0.30], fin: FIST, ...ML };
const MB = { hip: [0, -0.020, -0.006], hipR: [0.02, 0, 0], spine: [0.045, 0, 0], chest: [0.060, 0, 0], neck: [0.170, 0, 0], head: [0.080, 0, 0] }, HOLD = [0, 0, 0, 1];
const p_mo_idle = { as: 'idle', loop: true, dur: 26, expr: {}, breathe: 0.8, look: 0.75, keys: [{ t: 0, ...ESTAND, ...MB, hold: HOLD, L: mL, R: mR }],
  extra(P, t, c) { bend(P, c, 0.8); const n = floor(t / 13), u = t / 13 - n, g = sm(0.40, 0.52, u) * (1 - sm(0.80, 0.94, u)) * (n % 2 ? 1 : -1), w = drift(t * 0.4); add(P, 'hip', w * 0.004, 0, 0); add(P, 'neck', 0, g * 0.12, 0); add(P, 'head', 0.03 * Math.abs(g), g * 0.24, -g * 0.05); } };
const up = (y) => ({ hold: [0, 0, 0, 0.98 - y * 2], R: { ...mR, t: [0.020, 1.105 + y, 0.295] }, L: { ...mL, t: [0.060, 1.195 + y, 0.272] } });
const p_mo_tap = { dur: 5.0, out: 0.7, look: 0.3, breathe: 0.6, expr: {}, keys: [{ t: 0, ...ESTAND, ...MB, hold: HOLD, L: mL, R: mR }, ...[0.55, 1.25, 1.95].flatMap((t) => [{ t, ...up(0.060), head: [0.16, 0, 0] }, { t: t + 0.22, hold: HOLD, L: mL, R: mR, chest: [0.075, 0, 0], head: [0.18, 0, 0] }]), { t: 2.9, ...MB, head: [0.14, 0, 0], hold: HOLD, L: mL, R: mR }, { t: 3.8, ...MB, chest: [0.03, 0, 0], head: [-0.06, 0, 0], L: mL, R: mR }, { t: 5.0, ...MB, L: mL, R: mR }], extra(P, t, c) { bend(P, c, 0.8); } };
/** 守：陣筆斜橫在身前，兩手握桿，筆頭指地 */
const guard = K.ward({ ...S, ik: 1, t: [0.060, 0.960, 0.250], e: [0.80, -0.55, -0.10], fin: 'cup', clav: [0, 0.10] }, K.W([0.130, 1.200, 0.280], [0.88, -0.46, -0.10], [0.30, 0.88, 0.36], [-0.10, -0.40, 0.90], [0, 0.12]), { hold: [1, 0, 0, 0], expr: { angry: 0.35 } });

/* 雲嵐 */
const [YL, YR] = wide(0.026), YB = { hip: [0, -0.022, -0.020], hipR: [0.05, 0, 0], spine: [0.080, 0, 0], chest: [0.110, 0, 0], neck: [0.240, 0, 0], head: [0.190, 0, 0] }, UPR = { hip: [0, -0.008, 0], hipR: [0, 0, 0], spine: [-0.010, 0, 0], chest: [-0.070, 0, 0], neck: [0.080, 0, 0], head: [-0.020, 0, 0] };
const TIP = F([[0.46, 0.40, 0.05], [0.04, 0.08, 0], [0.62, 0.74, 0], [0.76, 0.84, 0], [0.82, 0.84, 0]]), yR = { ...S, clav: [0.02, 0.12], ik: 1, t: [0.120, 1.070, 0.330], e: [0.92, -0.34, -0.10], h: [-0.10, -0.46, 0.88], p: [-0.46, -0.84, -0.20], fin: TIP, ...YR }, yL = { ...S, clav: [0.02, 0.10], ik: 1, t: [-0.040, 1.045, 0.225], e: [0.90, -0.42, -0.08], h: [-0.90, -0.12, 0.40], p: [-0.12, 0.62, -0.76], fin: F([[0.30, 0.30, 0.1], [0.50, 0.62, 0], [0.56, 0.68, 0], [0.62, 0.70, 0], [0.66, 0.70, 0]]), ...YL };
const p_yunlan_idle = { as: 'idle', loop: true, dur: 24, expr: { smile: 0.10 }, breathe: 0.9, look: 0.35, keys: [{ t: 0, ...ESTAND, ...YB, L: yL, R: yR }],
  extra(P, t) { const u = (t % 24) / 24, k = sm(0.60, 0.68, u) * (1 - sm(0.90, 0.98, u)), a = t * 1.7, q = 1 - k; for (const n of ['hip', 'hipR', 'spine', 'chest', 'neck', 'head']) add(P, n, ...UPR[n].map((v, i) => (v - YB[n][i]) * k)); // k：直起身，兩手收回身前
    add(P, 'R.t', q * (0.040 * sin(a) + 0.018 * sin(a * 2.3)) - 0.03 * k, q * 0.014 * cos(a * 1.6) + 0.02 * k, q * 0.045 * cos(a) - 0.075 * k); add(P, 'R.h', 0.10 * q * sin(a - 0.5), 0, 0); add(P, 'L.t', q * 0.012 * sin(a), 0, 0.012 * q * cos(a)); add(P, 'head', 0.02 * drift(t, 1), q * 0.06 * sin(a - 0.6), 0.04 * drift(t * 0.6, 3)); fingers(P, t, 'L', 0.5); } };
const AIR = { ...yR, clav: [0.06, 0.14], e: [0.88, -0.48, 0.02], h: [-0.06, 0.62, 0.78], p: [-0.40, -0.50, 0.40] }, HI = { ...yL, t: [-0.050, 1.170, 0.255] };
/** 一朵雲的筆順：由左下繞三個弧頭到右，尾巴往下收 */
const cloud = (s) => { const a = s * 3 * PI, i = Math.min(2.999, s * 3), n = floor(i), f = i - n, c = [-0.055, 0.010, 0.075][n], r = [0.045, 0.060, 0.040][n]; void a; return [c - r * cos(f * PI), r * sin(f * PI) + [0, 0.012, -0.004][n]]; };
const p_yunlan_draw = { dur: 6.0, out: 0.7, look: 0, breathe: 0.6, expr: { smile: 0.35 }, carry: 3, keys: [{ t: 0, ...ESTAND, ...YB, L: yL, R: yR }, { t: 0.8, ...UPR, neck: [0.06, 0.02, 0], L: HI, R: { ...AIR, t: [0.090, 1.300, 0.400] } }, { t: 4.4, ...UPR, neck: [0.06, 0, 0], L: HI, R: { ...AIR, t: [0.090, 1.300, 0.400] } }, { t: 6.0, ...YB, L: yL, R: yR }],
  extra(P, t) { const k = sm(0.6, 1.0, t) * (1 - sm(4.2, 4.8, t)), s = Math.min(1, Math.max(0, (t - 1.0) / 2.9)), [x, y] = cloud(s); add(P, 'R.t', -x * k * 1.3, y * k * 1.3, 0); add(P, 'head', -0.10 * y * k, x * 0.9 * k, 0.05 * k * sin(t)); } };
const p_yunlan_talk = { ...p_yunlan_idle, as: 'talk', dur: 8, look: 1, minFade: 0.4, expr: { smile: 0.28 }, keys: [{ t: 0, ...ESTAND, ...UPR, L: yL, R: { ...yR, t: [0.150, 1.150, 0.290], h: [-0.10, 0.50, 0.84], p: [-0.70, 0.55, -0.40] } }, { t: 1.6, head: [0.03, 0.04, 0.05], R: { ...yR, t: [0.190, 1.180, 0.270], h: [0.05, 0.56, 0.80], p: [-0.70, 0.55, -0.40] } }, { t: 3.4, head: [0, -0.04, -0.04], R: { ...yR, t: [0.080, 1.090, 0.250] } }, { t: 6.2, head: [-0.02, 0.02, 0.03], R: { ...yR, t: [0.080, 1.090, 0.250] } }], extra(P, t) { fingers(P, t, 'R', 1); fingers(P, t, 'L', 0.5); } };
/** 掌門遇妖：不躲，一指畫在身前 */
const seal = { ...K.ward({ ...S, ...yL }, { ...AIR, t: [0.060, 1.280, 0.400] }, { near: 'R', expr: { angry: 0.12 } }), carry: 3 }, w0 = seal.extra; seal.extra = (P, t, c) => { w0(P, t, c); add(P, 'R.t', 0.075 * sin(t * 2.2), 0.050 * sin(t * 4.4), 0); };
FEAR.mo = { cane_guard: 'p_mo_guard', guard: 'p_mo_guard' }; FEAR.yunlan = { guard: 'p_yunlan_guard', palm: 'p_yunlan_guard' };
addClips({ p_mo_idle, p_mo_tap, p_mo_guard: { ...guard, as: 'guard' }, p_yunlan_idle, p_yunlan_draw, p_yunlan_talk, p_yunlan_guard: { ...seal, as: 'guard' } });
