// 雲裳、慕容凌霄、趙小安：站姿、小動作與遇妖的樣子。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。
//   p_yun_idle：左手按在腰前、右袖垂著像收了一半的帆，罩著面紗時臉略側（頭骨的 userData.open＝面紗不在臉上，正面看人）。p_yun_veil：左手解開面紗，正面看你，笑一下，再掛回去。
//   p_mu_idle：右手負在身後，抬下巴。p_mu_praise：聽見誇獎，先得意，忽然轉過頭去，手摸鼻尖。
//   p_zhao_*：carry 1 旗立在右手、2 扛上肩、3 兩手橫握（people/zhao.js）。站得太直，腳跟離地。
import { addClips, add, set, drift, sm, hash, CLIPS } from '../anim/clips.js';
import { hilt, flatten, footPivot } from '../anim/ik.js';
import { MSTAND, BACK, fingers } from '../anim/clips_men.js';
import { WSTAND } from '../anim/clips_women.js';
import { CSTAND, at, overlay } from '../anim/clips_child.js';
import { K } from '../anim/clips_react.js';
const { sin, cos, abs, max, floor } = Math, F = (a) => a.flat(), S = MSTAND.L;

/** 動作片段與隨身物之間的小紙條：記在頭骨上（lift 面紗、sway 旗竿、open 面紗已解） */
const mark = (c) => c.rig.map.head.userData;

/* 雲裳 */
const YF = { L: { foot: [0.002, 0, 0.024], fr: [0, 0.16, 0], toe: 0, knee: [0.08, 0, 1] }, R: { foot: [0.002, 0, -0.020], fr: [0, 0.22, 0], toe: 0, knee: [0.08, 0, 1] } };
const YB = { hip: [-0.004, -0.008, 0], hipR: [0, -0.05, 0.008], spine: [0, -0.02, -0.008], chest: [-0.018, -0.03, -0.006], neck: [0.085, 0, 0], head: [-0.020, 0, 0] };
const LAY = { clav: [0, 0.05], ik: 1, t: [0.026, 1.085, 0.196], e: [0.97, -0.20, -0.12], h: [-0.90, -0.10, 0.10], p: [-0.10, -0.30, -0.94], fin: F([[0.30, 0.34, -0.10], [0.34, 0.36, -0.05], [0.36, 0.40, 0], [0.38, 0.42, 0.04], [0.40, 0.44, 0.09]]) };
const yL = { ...WSTAND.L, ...LAY, t: [0.070, 1.140, 0.245], h: [-0.84, 0.02, 0.54], ...YF.L }, yR = { ...S, clav: [-0.02, 0.02], u: [0.420, -0.890, -0.060], f: [0.200, -0.930, 0.300], h: [-0.10, -0.90, 0.42], p: [-0.94, 0.06, -0.10], fin: 'soft', ...YF.R };
const shy = (P, k) => { add(P, 'chest', 0, -0.05 * k, 0); add(P, 'neck', 0.02 * k, -0.17 * k, 0); add(P, 'head', 0.05 * k, -0.27 * k, 0.05 * k); };
const p_yun_idle = { as: 'idle', loop: true, dur: 24, expr: { smile: 0.14 }, breathe: 0.9, look: 0.7, keys: [{ t: 0, ...WSTAND, ...YB, L: yL, R: yR }],
  extra(P, t, c) { const w = drift(t * 0.55) * 0.7, n = floor(t / 9), u = t / 9 - n, g = sm(0.30, 0.42, u) * sm(0.80, 0.66, u); shy(P, mark(c).open ? 0 : 0.85 - 0.5 * g); add(P, 'hip', w * 0.006, -0.001 * abs(w), 0); add(P, 'spine', 0, 0, -w * 0.008); add(P, 'head', 0.010 * drift(t, 4), 0, 0.012 * drift(t, 1)); fingers(P, t, 'L', 0.4); fingers(P, t + 3, 'R', 0.4); } };
const HOOK = { clav: [0.10, 0.04], ik: 1, t: [0.128, 1.440, 0.120], e: [0.92, -0.38, 0.02], h: [-0.46, 0.80, -0.34], p: [-0.60, -0.40, -0.66], fin: F([[0.42, 0.36, 0.1], [0.42, 0.50, 0], [0.34, 0.46, 0], [0.26, 0.36, 0], [0.20, 0.30, 0]]) };
const p_yun_veil = { dur: 6.4, out: 0.7, look: 0.4, breathe: 0.8, expr: { smile: 0.40 }, keys: [{ t: 0, ...WSTAND, ...YB, L: yL, R: yR }, { t: 0.9, neck: [0.10, -0.04, 0], head: [0.05, -0.06, 0.02], L: { ...HOOK } }, { t: 1.25, L: { ...HOOK } }, { t: 1.75, neck: [0.08, 0, 0], head: [-0.02, 0, 0], L: { ...HOOK, t: [0.030, 1.385, 0.235], h: [-0.86, 0.50, 0.0] } }, { t: 2.3, L: { ...LAY, t: [0.040, 1.250, 0.235] } }, { t: 2.9, head: [-0.02, 0, 0.05], L: yL }, { t: 4.4, head: [-0.02, 0, 0.05], L: { ...LAY, t: [0.040, 1.250, 0.235] } }, { t: 4.95, L: { ...HOOK, t: [0.030, 1.385, 0.235], h: [-0.86, 0.50, 0.0] } }, { t: 5.5, neck: [0.10, -0.04, 0], head: [0.05, -0.06, 0.02], L: { ...HOOK } }, { t: 6.4, ...YB, L: yL, R: yR }],
  extra(P, t, c) { const k = sm(1.20, 1.85, t) * sm(5.35, 4.80, t); mark(c).lift = k; if (!mark(c).open) shy(P, sm(0.7, 0, t) + sm(5.7, 6.4, t)); fingers(P, t, 'R', 0.4); } };
/** 還不肯掀面紗的時候（與不戴之後）：只抬手理一理耳邊 */
const p_yun_fix = { ...p_yun_veil, dur: 3.6, expr: { smile: 0.15 }, keys: [p_yun_veil.keys[0], p_yun_veil.keys[1], { t: 1.9, neck: [0.10, -0.10, 0], head: [0.09, -0.12, 0.04], L: { ...HOOK, t: [0.122, 1.425, 0.125] } }, { t: 3.6, ...YB, L: yL, R: yR }], extra(P, t, c) { if (!mark(c).open) shy(P, 0.85 * (0.5 + 0.5 * sm(1.0, 0, t) + 0.5 * sm(2.6, 3.6, t))); fingers(P, t, 'L', 0.8); fingers(P, t, 'R', 0.4); } };
/** 守勢：右袖舉起擋在身前像一張帆，左手捏訣 */
const SAIL = K.H([0.030, 1.345, 0.330], [0.86, -0.42, 0.16], [-0.70, 0.66, 0.10], [-0.16, -0.10, 0.97], 'palm', [0.02, 0.12]);
const p_yun_palm = { ...K.ward({ ...S, ...K.SEAL, t: [0.075, 1.195, 0.195] }, SAIL, { near: 'R', expr: { angry: 0.20 } }, { ...K.SIDEON, hipR: [0.03, 0.24, 0], spine: [0.01, 0.08, 0], chest: [-0.02, 0.10, 0], neck: [0.05, -0.14, 0], head: [0, -0.20, 0] }), as: 'palm' };

/* 慕容凌霄 */
const MF = { L: { foot: [0.040, 0, 0.052], fr: [0, 0.42, 0], knee: [0.20, 0, 1] }, R: { foot: [0.026, 0, -0.028], fr: [0, 0.22, 0], knee: [0.10, 0, 1] } };
const MB = { hip: [-0.020, -0.010, 0], hipR: [0, 0.10, -0.022], spine: [-0.012, 0, 0.018], chest: [-0.070, 0.02, 0.006], neck: [0.075, 0.03, 0], head: [-0.155, 0.05, -0.025] };
const HANG = { ...S, clav: [-0.06, -0.02], u: [0.300, -0.945, -0.060], f: [0.150, -0.940, 0.290], h: [0.06, -0.965, 0.24], p: [-0.92, -0.10, 0.34], fin: 'soft' }, mR = { ...BACK, ...MF.R }, mL = { ...HANG, ...MF.L };
const p_mu_idle = { as: 'idle', loop: true, dur: 24, expr: { smile: 0.06 }, breathe: 1, look: 0.5, keys: [{ t: 0, ...MSTAND, ...MB, L: mL, R: mR }],
  extra(P, t) { const w = drift(t * 0.5) * 0.7, n = floor(t / 8), u = t / 8 - n, g = (hash(n + 3) < 0.6 ? 1 : -0.7) * sm(0.35, 0.46, u) * sm(0.84, 0.70, u); add(P, 'hip', w * 0.006, 0, 0); add(P, 'spine', 0, 0, -w * 0.008); add(P, 'neck', 0, g * 0.14, 0); add(P, 'head', -0.03 * abs(g), g * 0.24, 0.03 * g); fingers(P, t, 'L', 0.9); } }; // 斜眼看一下，又收回來
const NOSE = { ...S, clav: [0.02, 0.10], ik: 1, t: [0.040, 1.340, 0.200], e: [0.86, -0.50, 0.06], h: [-0.52, 0.84, 0.02], p: [-0.50, -0.20, -0.84], fin: F([[0.60, 0.40, 0.1], [0.14, 0.24, 0], [0.70, 0.90, 0], [0.86, 1.00, 0], [0.92, 1.00, 0]]) }, AWAY = { hipR: [0, -0.06, -0.022], spine: [0, -0.06, 0.018], chest: [-0.045, -0.16, 0], neck: [0.10, -0.26, 0], head: [-0.02, -0.46, -0.05] };
const p_mu_praise = { dur: 5.0, out: 0.8, look: 0, breathe: 0.8, expr: { smile: 0.35, shy: 0.9 }, keys: [{ t: 0, ...MSTAND, ...MB, L: mL, R: mR }, { t: 0.55, ...MB, chest: [-0.105, 0.02, 0], head: [-0.22, 0.05, 0] }, { t: 1.0, ...MB, chest: [-0.105, 0.02, 0], head: [-0.22, 0.05, 0], L: mL }, { t: 1.45, ...AWAY, L: { ...HANG, ...MF.L } }, { t: 2.0, ...AWAY, L: { ...NOSE, ...MF.L } }, { t: 2.9, ...AWAY, L: { ...NOSE, ...MF.L } }, { t: 3.5, ...AWAY, neck: [0.10, -0.16, 0], head: [0.02, -0.26, -0.06], L: mL }, { t: 4.1, ...AWAY, L: mL }, { t: 5.0, ...MB, L: mL, R: mR }], // 轉頭，忍不住偷看一眼，又轉回去
  extra(P, t) { const k = sm(2.0, 2.2, t) * sm(2.9, 2.7, t); add(P, 'L.t', 0.003 * sin(t * 12) * k, 0.004 * sin(t * 12) * k, 0); } };
/** 守勢：左手仍負在背後，右手單劍平指 */
const p_mu_guard = { ...K.ward({ ...BACK }, K.W([0.150, 1.300, 0.330], [0.88, -0.44, -0.10], [-0.10, 0.10, 0.99], [0, -0.98, 0.10]), { near: 'R', expr: { angry: 0.18 } }, { ...K.SIDEON, hipR: [0.02, 0.34, 0], spine: [-0.01, 0.12, 0], chest: [-0.05, 0.14, 0], neck: [0.06, -0.24, 0], head: [-0.08, -0.32, -0.02] }), as: 'sword_guard' };

/* 趙小安 */
const FIST = F([[0.55, 0.40, 0.2], [1.05, 1.10, 0], [1.10, 1.15, 0], [1.12, 1.15, 0], [1.12, 1.12, 0]]), POLE = { ...S, clav: [0, 0.04], ik: 1, t: at(0.215, 0.880, 0.120), e: [0.66, -0.62, -0.42], ...hilt([0.04, 1, 0], [0.10, 0, 1]), fin: FIST }, SEAM = { ...S, clav: [-0.08, -0.04], u: [0.165, -0.985, -0.020], f: [0.050, -0.995, 0.080], h: [0.02, -1, 0.05], p: [-0.99, -0.02, 0.06], fin: F([[0.10, 0.10, 0], [0.04, 0.05, 0], [0.04, 0.05, 0], [0.04, 0.05, 0], [0.06, 0.06, 0]]) };
const FT = { foot: [-0.012, 0, 0], fr: [0, 0.14, 0], knee: [0.04, 0, 1] }, zL = { ...SEAM, ...FT }, zR = { ...POLE, ...FT }, ZB = { hip: [0, 0.004, 0], chest: [-0.085, 0, 0], neck: [0.055, 0, 0], head: [-0.050, 0, 0] };
const tip = (P, a) => { const [y, z] = footPivot(a); for (const s of ['L', 'R']) { add(P, `${s}.foot`, 0, y, z); add(P, `${s}.fr`, a); add(P, `${s}.toe`, -a * 0.8); } add(P, 'hip', 0, 0.052 * a, 0.022 * a); };
const p_zhao_idle = { as: 'idle', loop: true, dur: 20, carry: 1, expr: { smile: 0.34 }, breathe: 1.2, look: 0.8, keys: [{ t: 0, ...CSTAND, ...ZB, L: zL, R: zR }],
  extra(P, t, c) { const n = floor(t / 5), u = (t / 5 - n) * 5, sag = sm(3.0, 3.9, u) * sm(4.5, 4.2, u), q = 0.40 * (1 - 0.85 * sag) + 0.05 * sin(t * 3.1) + 0.03 * sin(t * 7.3); tip(P, q); add(P, 'hipR', 0, 0, 0.014 * sin(t * 2.3)); add(P, 'spine', 0.03 * sag, 0, -0.012 * sin(t * 2.3)); add(P, 'chest', 0.05 * sag, 0, 0); add(P, 'head', 0.03 * sag, 0.07 * drift(t, 2), 0.03 * drift(t, 1)); mark(c).sway = 0.25 * sin(t * 1.3); } }; // 撐到腿痠，鬆一下，又趕緊站直
const HI = { ...POLE, t: at(0.150, 1.330, 0.160), e: [0.80, -0.46, -0.10], clav: [0.10, 0.02] }, HI2 = { ...S, clav: [0.10, 0.10], ik: 1, t: at(0.070, 0.990, 0.245), e: [0.86, -0.44, 0.10], ...hilt([0.04, 1, 0], [-0.60, 0, 0.8]), fin: FIST };
const p_zhao_cheer = { dur: 4.8, out: 0.6, carry: 1, look: 0.4, breathe: 0.8, expr: { smile: 0.8, joy: 0.45 }, keys: [{ t: 0, ...CSTAND, ...ZB, L: zL, R: zR }, { t: 0.45, hip: [0, -0.060, 0], chest: [0.02, 0, 0], L: { ...zL }, R: { ...zR } }, { t: 0.95, ...ZB, chest: [-0.12, 0, 0], head: [-0.12, 0, 0], L: { ...HI2, ...FT }, R: { ...HI, ...FT } }, { t: 3.2, ...ZB, chest: [-0.12, 0, 0], head: [-0.12, 0, 0], L: { ...HI2, ...FT }, R: { ...HI, ...FT } }, { t: 3.7, ...ZB, L: { ...zL }, R: { ...zR } }, { t: 4.8, ...ZB, L: zL, R: zR }],
  extra(P, t, c) { const k = sm(0.8, 1.1, t) * sm(3.4, 3.1, t), s = sin(t * 7.0); tip(P, 0.40 + 0.12 * k * abs(cos(t * 7.0))); add(P, 'hipR', 0, 0, 0.05 * s * k); add(P, 'chest', 0, 0.06 * s * k, 0.05 * s * k); add(P, 'L.t', 0.022 * s * k, 0, 0); add(P, 'R.t', -0.022 * s * k, 0, 0); mark(c).sway = s * k; } };
/* 走、跑：旗子扛在右肩 */
const SHO = { ...S, clav: [0.02, 0.08], ik: 1, t: at(0.090, 0.950, 0.235), e: [0.74, -0.66, -0.12], ...hilt([0.02, 0.45, -0.89], [-0.20, 0.86, 0.46]), fin: FIST }, sho = flatten({ R: SHO }), haul = (n) => ({ ...CLIPS[n], carry: 2, extra(P, t, c) { CLIPS[n].extra(P, t, c); const o = {}; for (const s of ['foot', 'fr', 'toe', 'knee']) o[s] = 1; overlay(P, sho.filter(([k]) => !o[k.split('.')[1]]), 1); add(P, 'R.t', 0, 0.006 * cos(c.phase * Math.PI * 4), 0); } }), p_zhao_walk = haul('c_walk'), p_zhao_run = haul('c_run');
const p_zhao_talk = { ...p_zhao_idle, as: 'talk', dur: 8, expr: { smile: 0.5 }, look: 1, minFade: 0.35, keys: [{ t: 0, ...CSTAND, ...ZB, L: zL, R: zR }, { t: 1.2, head: [0.04, 0, 0.05], L: { ...FT, ...S, ik: 1, clav: [0.02, 0.05], t: at(0.150, 1.020, 0.200), e: [0.80, -0.55, -0.2], h: [0.10, 0.80, 0.55], p: [-0.40, 0.40, 0.80], fin: 'open' } }, { t: 2.4, head: [-0.02, 0, -0.04] }, { t: 3.6, head: [0, 0, 0.02], L: zL }, { t: 6.0, head: [0.05, 0, 0], L: zL }] };
/** 遇妖：兩手橫握掃帚擋在身前，腿在抖；受驚時抱緊竿子 */
const G1 = { ...S, ik: 1, clav: [0.02, 0.10], t: at(0.150, 1.080, 0.225), e: [0.82, -0.52, -0.10], ...hilt([-0.50, 0.70, 0.35], [0.20, -0.30, 0.90]), fin: FIST }, G2 = { ...S, ik: 1, clav: [0, 0.08], t: at(0.130, 0.840, 0.190), e: [0.80, -0.40, -0.45], ...hilt([0.50, 0.70, 0.35], [-0.20, -0.30, 0.90]), fin: FIST };
const brave = (o) => ({ ...K.ward(G1, G2, { carry: 3, expr: { angry: 0.30, sad: 0.35 } }), ...o }), shake = (c) => ({ ...c, extra(P, t, x) { c.extra(P, t, x); const q = 0.004 * sin(t * 31); add(P, 'L.knee', q * 8, 0, 0); add(P, 'R.knee', -q * 8, 0, 0); add(P, 'hip', q * 0.6, 0, 0); } }), p_zhao_guard = shake(brave({ as: 'guard' })), p_zhao_palm = shake(brave({ as: 'palm' }));
void set; void max;
addClips({ p_yun_idle, p_yun_veil, p_yun_fix, p_yun_palm, p_yun_guard: { ...p_yun_palm, as: 'guard' }, p_mu_idle, p_mu_praise, p_mu_guard, p_zhao_idle, p_zhao_cheer, p_zhao_walk, p_zhao_run, p_zhao_talk, p_zhao_guard, p_zhao_palm });
