// 玄松長老、赤陽長老、玄霜仙子、白衣女子的站姿、小動作與走跑。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。
//   p_xuansong_idle：身子歪向一側，左手負後，右手豎著松枝拂塵，閉眼聽。p_xuansong_ear：側耳，聽見了，睜眼一笑，拂塵一甩搭上臂彎。
//   p_chiyang_idle：兩手叉腰，挺著肚子。p_chiyang_laugh：仰頭大笑，笑到一半發現鬍子冒煙，兩手去拍。
//   p_xuanshuang_idle：兩手攏在袖裡，一動也不動（只有衣角與垂帶在動）。p_xuanshuang_frost：抬指輕觸左眉尾的霜，看一眼指尖。
//   p_baiyi_idle：重心全壓在一條腿上，左手橫抱、右手提著酒葫蘆靠在肩邊（carry: 1，葫蘆在右手；沒寫的片段掛在腰間）。p_baiyi_sip：仰頭喝一口，用手背掩著打個呵欠。拿起劍（armed）時用共用的守勢，人才站直。
import { addClips, add, drift, sm, CLIPS } from '../anim/clips.js';
import { fingers, BACK } from '../anim/clips_men.js';
import { ESTAND, bend } from '../anim/clips_elder.js';
import { WSTAND } from '../anim/clips_women.js';
import { K } from '../anim/clips_react.js';
const F = (a) => a.flat(), { sin, cos, PI, abs } = Math, S = ESTAND.L, sway = (P, t, k) => { const w = drift(t * 0.5) * k; add(P, 'hip', w * 0.006, 0, 0); add(P, 'spine', 0, 0, -w * 0.008); };
const HAND = (t, e, h, p, fin = 'soft', clav = [0, 0.05]) => ({ ik: 1, t, e, h, p, fin, clav });

/* 玄松長老 */
const XL = { ...S, ...BACK, foot: [0.018, 0, -0.030], fr: [0, 0.30, 0], knee: [0.20, 0, 1] }, XF = { foot: [0.030, 0, 0.040], fr: [0, 0.22, 0], knee: [0.16, 0, 1] };
const WHISK = { ...S, ...HAND([0.150, 1.120, 0.225], [0.86, -0.50, -0.08], [-0.42, 0.16, 0.89], [-0.86, -0.42, -0.28], 'fist'), ...XF };
const XB = { hip: [0.042, -0.018, 0], hipR: [0, 0.05, 0.034], spine: [0.006, 0.02, -0.085], chest: [-0.010, 0.03, -0.075], neck: [0.105, 0.05, -0.060], head: [-0.030, 0.12, -0.120] };
const p_xuansong_idle = { as: 'idle', loop: true, dur: 24, expr: { blink: 1, smile: 0.12 }, breathe: 1, look: 0, keys: [{ t: 0, ...ESTAND, ...XB, L: XL, R: WHISK }, { t: 11, ...XB, R: WHISK }, { t: 13, neck: [0.100, 0.10, -0.075], head: [-0.020, 0.22, -0.155], R: { ...WHISK, t: [0.150, 1.128, 0.225] } }, { t: 19, neck: [0.100, 0.10, -0.075], head: [-0.020, 0.21, -0.150], R: WHISK }, { t: 21.5, ...XB, R: WHISK }],
  extra(P, t, c) { bend(P, c, 0.9); sway(P, t, 1); add(P, 'head', 0.010 * drift(t, 4), 0, 0.008 * drift(t, 1)); fingers(P, t, 'L', 0.5); } };
const LAY = { ...WHISK, t: [-0.010, 1.250, 0.215], e: [0.80, -0.58, 0.02], h: [-0.90, 0.36, 0.24], p: [-0.10, -0.30, -0.95] }, FLICK = { ...WHISK, t: [0.300, 1.300, 0.300], h: [-0.10, 0.60, 0.79], p: [-0.86, -0.42, 0.22], clav: [0.05, 0.10] };
const p_xuansong_ear = { dur: 5.4, out: 0.7, look: 0.1, breathe: 0.8, expr: { smile: 0.55 }, keys: [{ t: 0, ...ESTAND, ...XB, L: XL, R: WHISK }, { t: 0.8, chest: [0.02, 0.10, -0.070], neck: [0.12, 0.16, -0.09], head: [-0.01, 0.30, -0.20], R: WHISK }, { t: 1.9, chest: [0.02, 0.10, -0.070], neck: [0.12, 0.16, -0.09], head: [-0.01, 0.31, -0.20], R: WHISK }, { t: 2.5, chest: [-0.04, 0, -0.03], neck: [0.08, 0, -0.02], head: [-0.05, 0, -0.04], R: FLICK }, { t: 3.0, chest: [-0.03, 0.06, -0.02], neck: [0.09, 0, 0], head: [-0.02, -0.02, 0.02], R: LAY }, { t: 4.5, chest: [-0.02, 0.05, -0.03], neck: [0.10, 0, 0], head: [0.03, -0.02, -0.03], R: LAY }, { t: 5.4, ...XB, L: XL, R: WHISK }], extra(P, t, c) { bend(P, c, 0.9); } };
const p_xuansong_talk = { ...p_xuansong_idle, as: 'talk', expr: { smile: 0.25 }, look: 1, minFade: 0.35, dur: 8, keys: [{ t: 0, ...ESTAND, ...XB, head: [-0.03, 0, -0.06], neck: [0.105, 0, -0.03], L: XL, R: WHISK }, { t: 2.2, head: [0.02, 0.02, -0.09], R: { ...WHISK, t: [0.160, 1.150, 0.245] } }, { t: 5, head: [-0.03, -0.02, -0.04], R: { ...WHISK, t: [0.175, 1.130, 0.235] } }] };
/** 走跑：手上的東西端著，不跟著甩 */
const hold = (base, as, R, k = 1, o = {}) => ({ ...CLIPS[base], as, ...o, keys: CLIPS[base].keys.map((q) => ({ ...q, R })), extra(P, t, c) { CLIPS[base].extra(P, t, c); const n = cos(c.phase * PI * 2 - 0.4); add(P, 'R.t', 0, 0.006 * sin(c.phase * PI * 4), 0.016 * n * k); } });

/* 赤陽長老 */
const CF = { L: { foot: [0.070, 0, 0.020], fr: [0, 0.42, 0], knee: [0.30, 0, 1] }, R: { foot: [0.074, 0, 0], fr: [0, 0.46, 0], knee: [0.32, 0, 1] } }, HIP = { ...S, ...HAND([0.220, 1.062, 0.030], [0.96, 0.04, -0.28], [-0.50, -0.40, 0.76], [-0.82, 0.30, -0.44], F([[0.10, 0.10, -0.2], [0.74, 0.86, 0], [0.84, 0.94, 0], [0.90, 0.98, 0], [0.94, 0.98, 0]]), [0.05, 0.02]) };
const cL = { ...HIP, ...CF.L }, cR = { ...HIP, ...CF.R }, CB = { hip: [0, -0.026, 0.020], hipR: [-0.05, 0, 0], spine: [-0.030, 0, 0], chest: [-0.060, 0, 0], neck: [0.080, 0, 0], head: [0.010, 0, 0] };
const p_chiyang_idle = { as: 'idle', loop: true, dur: 14, expr: { smile: 0.8, joy: 0.3 }, breathe: 1.5, look: 0.9, keys: [{ t: 0, ...ESTAND, ...CB, L: cL, R: cR }], extra(P, t) { sway(P, t, 1.4); const n = Math.floor(t / 7), u = t / 7 - n, g = sm(0.5, 0.58, u) * (1 - sm(0.82, 0.92, u)); add(P, 'chest', -0.03 * g, 0, 0); add(P, 'head', -0.05 * g, 0.10 * g * (n % 2 ? 1 : -1), 0); } };
const UPB = { hip: [0, -0.030, 0.035], hipR: [-0.06, 0, 0], spine: [-0.080, 0, 0], chest: [-0.140, 0, 0], neck: [0.02, 0, 0], head: [-0.170, 0.03, 0.03] }, DOWN = { spine: [0.05, 0, 0], chest: [0.02, 0, 0], neck: [0.22, 0, 0], head: [0.22, 0.05, -0.04] };
const PAT = { ...S, ...HAND([0.082, 1.325, 0.228], [0.90, -0.44, -0.02], [-0.62, 0.66, -0.30], [-0.50, -0.10, -0.86], 'flat', [0.08, 0.10]) }, OUT = { ...PAT, t: [0.140, 1.315, 0.278] };
const p_chiyang_laugh = { dur: 6.2, out: 0.6, look: 0.1, breathe: 1, expr: { joy: 0.95 }, keys: [{ t: 0, ...ESTAND, ...CB, L: cL, R: cR }, { t: 0.7, ...UPB, L: cL, R: cR }, { t: 2.6, ...UPB, head: [-0.15, -0.03, -0.02], L: cL, R: cR }, { t: 3.2, ...DOWN, L: cL, R: cR }, { t: 3.6, ...DOWN, L: { ...OUT, ...CF.L }, R: { ...PAT, ...CF.R } }, { t: 3.85, L: { ...PAT, ...CF.L }, R: { ...OUT, ...CF.R } }, { t: 4.1, L: { ...OUT, ...CF.L }, R: { ...PAT, ...CF.R } }, { t: 4.35, L: { ...PAT, ...CF.L }, R: { ...OUT, ...CF.R } }, { t: 4.6, ...DOWN, L: { ...OUT, ...CF.L }, R: { ...PAT, ...CF.R } }, { t: 5.4, ...CB, head: [0.05, 0, 0], L: cL, R: cR }, { t: 6.2, ...CB, L: cL, R: cR }],
  extra(P, t) { const k = sm(0.6, 0.9, t) * (1 - sm(2.6, 3.0, t)); add(P, 'chest', 0.022 * k * sin(t * 21), 0, 0); add(P, 'head', 0.018 * k * sin(t * 21 - 0.8), 0, 0); add(P, 'hip', 0, 0.005 * k * abs(sin(t * 10.5)), 0); } };
const OPEN = { ...S, ...HAND([0.290, 1.200, 0.330], [0.86, -0.50, -0.10], [0.16, 0.36, 0.92], [-0.30, 0.90, -0.30], 'open', [0, 0.10]), ...CF.R };
const p_chiyang_talk = { ...p_chiyang_idle, as: 'talk', dur: 7, look: 1, minFade: 0.35, expr: { smile: 0.7 }, keys: [{ t: 0, ...ESTAND, ...CB, L: cL, R: cR }, { t: 1.2, chest: [-0.03, 0.06, 0], R: OPEN }, { t: 2.2, chest: [-0.05, 0.02, 0], head: [-0.03, 0, 0.03], R: { ...OPEN, t: [0.310, 1.240, 0.310] } }, { t: 3.6, ...CB, R: cR }] };

/* 玄霜仙子：手攏在袖裡，不呼不吸似的 */
const FOLD = (t, h, clav = [0.03, 0.09]) => ({ ...WSTAND.L, ...HAND(t, [0.92, -0.38, -0.06], h, [-0.10, -0.20, -0.97], F([[0.24, 0.20, 0], [0.30, 0.36, 0.02], [0.34, 0.42, 0], [0.38, 0.46, -0.02], [0.42, 0.48, -0.05]]), clav), foot: [0, 0, 0], fr: [0, 0.10, 0], knee: [0.04, 0, 1] });
const sL = FOLD([0.050, 1.090, 0.222], [-0.99, -0.04, 0.10]), sR = FOLD([0.050, 1.070, 0.196], [-0.99, 0.0, 0.08]), SB = { hip: [0, -0.004, 0], spine: [-0.006, 0, 0], chest: [-0.045, 0, 0], neck: [0.075, 0, 0], head: [-0.020, 0, 0] };
const p_xuanshuang_idle = { as: 'idle', loop: true, dur: 20, expr: {}, breathe: 0.15, look: 0.35, still: true, keys: [{ t: 0, ...WSTAND, ...SB, L: sL, R: sR }] };
const TOUCH = { ...sL, ...HAND([0.152, 1.414, 0.206], [0.90, -0.42, 0.06], [-0.46, 0.80, -0.38], [-0.35, -0.55, -0.75], 'sword', [0.12, 0.08]) }, SEE = { ...TOUCH, t: [0.120, 1.250, 0.285], h: [-0.45, 0.86, 0.20], p: [-0.20, 0.12, -0.97] };
const p_xuanshuang_frost = { dur: 5.6, out: 0.7, look: 0, breathe: 0.2, expr: {}, keys: [{ t: 0, ...WSTAND, ...SB, L: sL, R: sR }, { t: 1.2, L: { ...TOUCH, t: [0.140, 1.360, 0.240] } }, { t: 1.7, ...SB, head: [-0.010, 0.05, 0.02], L: TOUCH }, { t: 2.5, ...SB, head: [-0.010, 0.05, 0.02], L: TOUCH }, { t: 3.3, ...SB, neck: [0.16, 0.06, 0], head: [0.150, 0.14, 0], L: SEE }, { t: 4.4, ...SB, neck: [0.16, 0.06, 0], head: [0.150, 0.14, 0], L: SEE }, { t: 5.6, ...SB, L: sL, R: sR }], extra() {} };
const p_xuanshuang_talk = { ...p_xuanshuang_idle, as: 'talk', look: 1, minFade: 0.35 };
/** 走：上身釘住，像滑過去 */
const p_xuanshuang_walk = { ...CLIPS.w_walk, keys: [{ t: 0, ...WSTAND, L: sL, R: sR }], extra(P, t, c) { CLIPS.w_walk.extra(P, t, c); const n = cos(c.phase * PI * 2); add(P, 'chest', 0, -n * 0.11 * c.k, 0); add(P, 'spine', 0, -n * 0.03 * c.k, 0); } };

/* 白衣女子 */
const BF = { L: { foot: [0.034, 0, 0.074], fr: [0, 0.42, 0], toe: 0, knee: [0.34, 0, 1] }, R: { foot: [-0.004, 0, -0.024], fr: [0, 0.20, 0], toe: 0, knee: [0.08, 0, 1] } };
const YB = { hip: [-0.062, -0.024, 0.030], hipR: [-0.05, 0.10, -0.110], spine: [0.020, -0.02, 0.110], chest: [0.085, -0.04, 0.060], neck: [0.110, -0.04, -0.020], head: [0.000, -0.06, -0.120] };
const HUG = { ...WSTAND.L, ...HAND([-0.030, 1.130, 0.195], [0.86, -0.50, -0.06], [-0.97, 0.10, 0.20], [-0.14, 0.02, -0.98], 'soft', [-0.02, 0.10]), ...BF.L }, JUG = { ...WSTAND.R, ...HAND([0.150, 1.285, 0.215], [0.70, -0.70, -0.10], [-0.62, 0.10, 0.78], [-0.72, -0.10, -0.68], 'fist', [0.02, 0.08]), ...BF.R };
const p_baiyi_idle = { as: 'idle', loop: true, dur: 26, carry: 1, expr: { blink: 0.34, smile: 0.16 }, breathe: 1.3, look: 0.5, keys: [{ t: 0, ...WSTAND, ...YB, L: HUG, R: JUG }, { t: 12, ...YB, R: JUG }, { t: 15.5, ...YB, neck: [0.17, -0.02, 0], head: [0.16, -0.02, -0.16], R: { ...JUG, t: [0.150, 1.262, 0.215] } }, { t: 17.0, ...YB, neck: [0.18, -0.02, 0], head: [0.20, -0.02, -0.17], R: { ...JUG, t: [0.150, 1.258, 0.215] } }, { t: 17.5, ...YB, neck: [0.08, -0.02, 0], head: [-0.05, -0.04, -0.06], R: JUG }, { t: 20, ...YB, R: JUG }],
  extra(P, t) { sway(P, t, 1.4); add(P, 'head', 0.014 * drift(t, 4), 0, 0.016 * drift(t, 1)); add(P, 'R.t', 0, 0.004 * sin(t * 1.3), 0.006 * drift(t, 3)); fingers(P, t, 'L', 0.7); } }; // 站著也能打瞌睡：頭一點一點沉下去，驚一下又抬起來
const SIP = { ...JUG, t: [0.072, 1.462, 0.236], e: [0.90, -0.20, 0.10], h: [-0.80, 0.58, -0.15], p: [-0.60, -0.776, 0.20], clav: [0.12, 0.10] }, YAWN = { ...HUG, t: [0.056, 1.402, 0.190], e: [0.82, -0.56, 0.02], h: [-0.88, 0.42, 0.10], p: [0.16, -0.10, 0.98], fin: 'flat', clav: [0.10, 0.08] };
const p_baiyi_sip = { dur: 7.0, out: 0.8, carry: 1, look: 0.1, breathe: 1.4, expr: { blink: 0.45, smile: 0.2 }, keys: [{ t: 0, ...WSTAND, ...YB, L: HUG, R: JUG }, { t: 0.9, ...YB, head: [-0.04, 0, -0.04], R: { ...SIP, t: [0.090, 1.400, 0.265] } }, { t: 1.4, ...YB, chest: [-0.02, 0, 0.03], neck: [-0.02, 0, 0], head: [-0.22, 0, 0], R: SIP }, { t: 2.7, ...YB, chest: [-0.03, 0, 0.03], neck: [-0.04, 0, 0], head: [-0.26, 0, 0], R: { ...SIP, t: [0.072, 1.476, 0.232], h: [-0.80, 0.50, -0.32], p: [-0.60, -0.70, 0.40] } }, { t: 3.5, ...YB, R: JUG }, { t: 4.3, ...YB, chest: [0, 0, 0.03], neck: [0.02, 0, 0], head: [-0.10, 0, 0.05], L: YAWN, R: JUG }, { t: 5.7, ...YB, chest: [-0.01, 0, 0.03], neck: [0.03, 0, 0], head: [-0.07, 0, 0.07], L: YAWN, R: JUG }, { t: 7.0, ...YB, L: HUG, R: JUG }] };
const p_baiyi_talk = { ...p_baiyi_idle, as: 'talk', dur: 9, look: 1, minFade: 0.35, expr: { blink: 0.24, smile: 0.3 }, keys: [{ t: 0, ...WSTAND, ...YB, L: HUG, R: JUG }, { t: 2, ...YB, head: [0.02, -0.02, -0.05], R: { ...JUG, t: [0.190, 1.300, 0.250] } }, { t: 4, ...YB, head: [0, -0.02, -0.12], R: JUG }] };
/** 走：拖著步子，葫蘆晃在身側 */
const DRAG = { ...JUG, t: [0.205, 1.090, 0.130], e: [0.80, -0.30, -0.50], h: [-0.30, -0.10, 0.94], p: [-0.92, -0.10, -0.32] };
const p_baiyi_walk = { ...CLIPS.w_walk, carry: 1, expr: { blink: 0.3 }, keys: CLIPS.w_walk.keys.map((q) => ({ ...q, chest: [0.045, 0, 0], neck: [0.12, 0, 0], head: [0.0, 0, -0.05], R: DRAG })), extra(P, t, c) { CLIPS.w_walk.extra(P, t, c); const n = cos(c.phase * PI * 2 - 0.4); add(P, 'R.t', 0, 0, 0.050 * n * c.k); add(P, 'hipR', 0, 0, 0.014 * n); add(P, 'head', 0, 0, -0.020 * n); } };

/* 遇妖：玄松把拂塵橫在身前、睜開眼；赤陽單手把劍平舉在腰側、另一掌前推；玄霜幾乎不動，只把劍提到身前；白衣女子這時才站直，劍尖斜指地面 */
const { ward, SIDEON } = K, g = (n, c) => ({ [n]: { ...c, as: c.as || 'sword_guard' } });
const whiskGuard = { ...ward({ ...K.SEAL, t: [0.060, 1.250, 0.300] }, { ...WHISK, t: [0.110, 1.300, 0.330], h: [-0.62, 0.44, 0.64], p: [-0.60, -0.76, -0.08], clav: [0.02, 0.10] }, { expr: { angry: 0.18 } }, { ...SIDEON, hip: [0, -0.050, 0] }), as: 'palm' };
const GUARDS = { ...g('p_xuansong_palm', whiskGuard),
  ...g('p_chiyang_guard', ward({ ...K.PUSH, t: [0.060, 1.330, 0.400] }, K.W([0.245, 1.120, 0.140], [0.90, -0.10, -0.42], [0.10, 0.22, 0.97], [0.05, -0.98, 0.20], [0.04, 0.04]), { expr: { angry: 0.30, smile: 0.25 } })),
  ...g('p_xuanshuang_guard', { ...ward({ ...WSTAND.L, ...BACK }, K.W([0.080, 1.150, 0.290], [0.88, -0.46, -0.08], [-0.10, 0.94, 0.32], [0.10, -0.30, 0.95], [0, 0.08]), { expr: { angry: 0.10 }, near: 'L' }, K.TALL), breathe: 0.3 }),
  ...g('p_baiyi_guard', ward({ ...K.SEAL, t: [0.075, 1.200, 0.230] }, K.W([0.260, 1.010, 0.170], [0.94, -0.10, -0.32], [0.24, -0.50, 0.83], [0.10, -0.84, -0.53], [0.02, 0.02]), { expr: { angry: 0.14, blink: 0.10 }, near: 'L' }, K.TALL)) };
addClips({ ...GUARDS, p_xuansong_idle, p_xuansong_ear, p_xuansong_talk, p_xuansong_walk: hold('e_walk', 'walk', WHISK, 1), p_xuansong_run: hold('e_run', 'run', { ...WHISK, t: [0.190, 1.120, 0.200] }, 2),
  p_chiyang_idle, p_chiyang_laugh, p_chiyang_talk, p_chiyang_walk: { ...CLIPS.e_walk, keys: CLIPS.e_walk.keys.map((q) => ({ ...q, chest: [-0.04, 0, 0], L: q.R })), extra(P, t, c) { CLIPS.e_walk.extra(P, t, c); const q = sin(c.phase * PI * 2 - 1.8) * c.k; add(P, 'L.u', 0.08, 0, 0.20 * q); add(P, 'L.f', 0.05, 0, 0.22 * q); add(P, 'R.u', 0.08, 0, 0); add(P, 'R.f', 0.05, 0, 0); add(P, 'L.foot', 0.022, 0, 0); add(P, 'R.foot', 0.022, 0, 0); add(P, 'hip', 0.012 * sin(c.phase * PI * 2), 0, 0); } },
  p_xuanshuang_idle, p_xuanshuang_frost, p_xuanshuang_talk, p_xuanshuang_walk, p_baiyi_idle, p_baiyi_sip, p_baiyi_talk, p_baiyi_walk });
