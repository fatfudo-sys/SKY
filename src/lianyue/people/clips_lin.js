// 林岫的站姿與小動作。左撇子：這裡一律照右撇子寫，animator 會整個鏡射，所以寫 L 的是她真正的右手（纏舊布的那隻、扶著右腰的鞘）。
//   p_lin_idle：背挺得筆直，重心壓在後腳，拇指抵著劍格（手由 avatar.js 貼到真正的鞘口：scab）；另一手垂在身側。
//   p_lin_cloth：小動作。抬起纏著舊布的手，低頭看那朵小紅梅，另一手把布條撫平。
import { addClips, add, drift, sm, hash } from '../anim/clips.js';
import { fingers } from '../anim/clips_men.js';
const FEET = { L: { foot: [-0.004, 0, 0.074], fr: [0, 0.10, 0], toe: 0, knee: [0.06, 0, 1] }, R: { foot: [0.002, 0, -0.058], fr: [0, 0.52, 0], toe: 0, knee: [0.30, 0, 1] } };
const BODY = { hold: [0, 0, 0, 0], turn: 0, hip: [-0.016, -0.010, -0.022], hipR: [0.02, -0.10, -0.030], spine: [-0.035, 0.03, 0.022], chest: [-0.050, 0.05, 0.014], neck: [0.04, 0.02, 0], head: [0.012, 0.03, 0] };
const GUARD = { clav: [-0.02, -0.04], ik: 1, t: [0.182, 1.000, 0.095], e: [0.80, -0.10, -0.62], h: [-0.42, -0.62, 0.66], p: [-0.86, -0.10, -0.50], fin: 'rest' };
const HANG = { clav: [-0.03, -0.03], ik: 1, t: [0.214, 0.925, 0.012], e: [0.82, 0.05, -0.56], h: [0.05, -0.98, 0.18], p: [-0.95, -0.08, -0.28], fin: 'rest' };
const L0 = { ...GUARD, ...FEET.L }, R0 = { ...HANG, ...FEET.R };
const p_lin_idle = { as: 'idle', loop: true, dur: 16, scab: true, expr: { smile: 0.0 }, breathe: 0.8, look: 0.8, keys: [{ t: 0, ...BODY, L: L0, R: R0 }],
  extra(P, t) { const w = drift(t * 0.5) * 0.5, n = Math.floor(t / 13), u = t / 13 - n, g = (hash(n + 9) - 0.45) * 2 * sm(0.42, 0.54, u) * (1 - sm(0.80, 0.93, u)); // 幾乎不動；偶爾側過臉看一眼
    add(P, 'hip', w * 0.005, 0, w * 0.004); add(P, 'spine', 0, 0, -w * 0.005); add(P, 'chest', 0, g * 0.05, 0); add(P, 'neck', 0, g * 0.12, 0); add(P, 'head', -0.02 * Math.abs(g), g * 0.24, 0.006 * drift(t, 1)); fingers(P, t, 'R', 1.0); } };

const LOOK = { spine: [-0.01, 0.04, 0.01], chest: [0.00, 0.05, 0.01], neck: [0.16, 0.10, 0], head: [0.17, 0.12, 0.03] };
const UP = { clav: [0, 0.05], ik: 1, t: [0.070, 1.190, 0.268], e: [0.86, -0.50, 0.02], h: [-0.93, 0.26, 0.22], p: [-0.14, -0.62, -0.77], fin: [[0.20, 0.20, 0], [0.16, 0.20, -0.02], [0.24, 0.28, 0], [0.32, 0.34, 0.02], [0.38, 0.40, 0.05]].flat() }; // 手背朝外
const TOUCH = { clav: [0, 0.06], ik: 1, t: [0.118, 1.150, 0.335], e: [0.88, -0.44, 0.10], h: [-0.86, 0.34, -0.10], p: [-0.10, 0.10, -0.99], fin: [[0.42, 0.30, 0.1], [0.22, 0.24, 0], [0.34, 0.34, 0], [0.62, 0.60, 0], [0.74, 0.70, 0.04]].flat() };
const p_lin_cloth = { dur: 4.6, out: 0.7, look: 0.1, breathe: 0.7, expr: { sad: 0.10, smile: 0.12 }, keys: [
  { t: 0, ...BODY, L: { ...L0 }, R: { ...R0 } }, { t: 0.9, ...LOOK, L: UP, R: { ...HANG } }, { t: 1.5, ...LOOK, L: UP, R: TOUCH }, { t: 2.3, L: UP, R: { ...TOUCH, t: [0.150, 1.140, 0.330] } }, { t: 3.0, ...LOOK, L: UP, R: { ...TOUCH } }, { t: 3.7, ...LOOK, L: UP, R: { ...HANG } }, { t: 4.6, ...BODY, L: { ...L0 }, R: { ...R0 } }],
  extra(P, t) { fingers(P, t, 'L', 0.8); } };
addClips({ p_lin_idle, p_lin_cloth });
