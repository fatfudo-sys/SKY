// 周執事的站姿、小動作與走跑；左臂一直夾著腋下的帳冊（帳冊綁在胸口，手只是托著下緣）。
//   p_zhou_idle：微駝、頭往前探，從鏡框上緣看人，右手在身前掐指算帳。p_zhou_collar：小動作。伸手替眼前的人把衣領扯正，端詳一下，再推一推眼鏡。
//   p_zhoux_*：畫皮扮的他。站得筆直、一動不動、嘴角始終掛著同一個笑，只有頭會轉。不眨眼寫在 forms/people.js 的 noBlink。
import { addClips, add, drift, sm, hash, CLIPS } from '../anim/clips.js';
import { MSTAND, fingers } from '../anim/clips_men.js';
import { FEAR } from './clips_fear.js';
import { K } from '../anim/clips_react.js';
const F = (a) => a.flat(), S = MSTAND.L, { sin, cos, PI, floor } = Math;
const FL = { foot: [0.010, 0, 0.012], fr: [0, 0.22, 0], toe: 0, knee: [0.12, 0, 1] }, FR = { foot: [0.012, 0, -0.016], fr: [0, 0.26, 0], toe: 0, knee: [0.16, 0, 1] };
/** 夾帳冊的左臂：上臂貼著書，前臂繞到前面，手掌托住書的下角 */
const BOOK = { clav: [-0.04, 0.05], ik: 1, t: [0.172, 1.105, 0.118], e: [0.80, -0.42, -0.42], h: [-0.34, 0.20, 0.92], p: [-0.62, 0.72, 0.30], fin: F([[0.10, 0.20, 0.20], [0.30, 0.44, 0.02], [0.34, 0.50, 0], [0.40, 0.54, -0.02], [0.46, 0.56, -0.05]]) };
const COUNT = { ...S, clav: [0, 0.06], ik: 1, t: [0.085, 1.090, 0.225], e: [0.86, -0.48, -0.16], h: [-0.52, 0.42, 0.74], p: [-0.46, 0.76, -0.46], fin: F([[0.42, 0.30, 0.10], [0.44, 0.70, 0.02], [0.46, 0.66, 0], [0.40, 0.52, -0.02], [0.44, 0.50, -0.05]]) };
const B = { hip: [0, -0.012, 0.004], hipR: [0, 0.02, 0.006], spine: [0.045, 0, 0], chest: [0.085, 0, 0.004], neck: [0.230, 0, 0], head: [-0.045, 0, 0] }, L = { ...BOOK, ...FL }, R = { ...COUNT, ...FR };
const p_zhou_idle = { as: 'idle', loop: true, dur: 22, expr: {}, breathe: 0.9, look: 0.9, keys: [{ t: 0, ...MSTAND, ...B, L, R }],
  extra(P, t) { const w = drift(t * 0.6) * 0.7, n = floor(t / 8), u = t / 8 - n, d = sm(0.15, 0.26, u) * (1 - sm(0.60, 0.70, u)), g = sm(0.72, 0.80, u) * (1 - sm(0.92, 1, u)) * (hash(n + 2) < 0.5 ? 1 : -1); // d 低頭掐指算、g 抬眼看一側
    add(P, 'hip', w * 0.006, 0, 0); add(P, 'neck', 0.05 * d, g * 0.08, 0); add(P, 'head', 0.10 * d - 0.03 * Math.abs(g), g * 0.14 - 0.05 * d, 0.03 * d); add(P, 'R.t', 0, 0.006 * sin(t * 1.1), 0);
    const k = (i) => 0.30 * d * Math.max(0, sin(t * 5.2 - i * 1.5)); add(P, 'R.fin', 0.10 * d * sin(t * 5.2), 0, 0, k(0), k(0), 0, k(1), k(1), 0, k(2), k(2), 0, k(3), k(3), 0); fingers(P, t, 'L', 0.3); } };
/** 整衣領：右手伸到對方領口高，捏住往下、往旁各扯一下 */
const PINCH = F([[0.46, 0.34, 0.10], [0.50, 0.62, 0], [0.62, 0.70, 0], [0.66, 0.74, 0], [0.70, 0.74, 0]]), REACH = { ...S, clav: [0.04, 0.16], ik: 1, t: [0.050, 1.375, 0.470], e: [0.78, -0.62, 0.05], h: [-0.14, 0.34, 0.93], p: [-0.50, -0.62, 0.30], fin: 'soft' }, PUSH = { ...S, clav: [0.06, 0.12], ik: 1, t: [0.034, 1.455, 0.205], e: [0.88, -0.46, 0.06], h: [-0.34, 0.90, -0.10], p: [0.30, -0.10, -0.94], fin: F([[0.40, 0.40, 0], [0.06, 0.08, 0], [0.70, 0.80, 0], [0.80, 0.84, 0], [0.84, 0.84, 0]]) };
const BR = { ...B, hip: [0, -0.014, 0.030], spine: [0.10, 0.10, 0], chest: [0.13, 0.12, 0], neck: [0.20, -0.08, 0], head: [-0.06, -0.10, 0.04] };
const p_zhou_collar = { dur: 5.4, out: 0.6, look: 0.4, breathe: 0.7, expr: {}, keys: [{ t: 0, ...MSTAND, ...B, L, R }, { t: 0.80, ...BR, R: { ...REACH, ...FR } }, { t: 1.10, R: { ...REACH, fin: PINCH, ...FR } }, { t: 1.40, head: [-0.02, -0.12, 0.08], R: { ...REACH, t: [0.050, 1.345, 0.455], fin: PINCH, ...FR } }, { t: 1.75, head: [-0.04, -0.08, -0.05], R: { ...REACH, t: [0.105, 1.365, 0.450], fin: PINCH, ...FR } }, { t: 2.10, R: { ...REACH, t: [0.090, 1.360, 0.440], ...FR } }, { t: 2.60, ...B, chest: [0.02, 0.02, 0], neck: [0.10, 0, 0], head: [-0.02, 0, 0.09], R: { ...COUNT, t: [0.110, 1.150, 0.250], ...FR } }, { t: 3.10, ...B, chest: [0.03, 0, 0], neck: [0.12, 0, 0], head: [0, 0, 0.04], R: { ...COUNT, t: [0.110, 1.150, 0.250], ...FR } }, { t: 3.60, ...B, R: { ...PUSH, ...FR } }, { t: 3.85, ...B, head: [-0.10, 0, 0], R: { ...PUSH, t: [0.034, 1.468, 0.200], ...FR } }, { t: 4.25, ...B, R: { ...PUSH, ...FR } }, { t: 5.4, ...B, L, R }], extra(P, t) { fingers(P, t, 'L', 0.3); } };
/** 說話：一根手指點著數條目 */
const POINT = { ...COUNT, t: [0.135, 1.165, 0.300], h: [-0.10, 0.72, 0.68], p: [-0.86, 0.10, 0.10], fin: F([[0.50, 0.44, 0.05], [0.06, 0.10, 0], [0.78, 0.88, 0], [0.84, 0.88, 0], [0.88, 0.88, 0]]), ...FR };
const p_zhou_talk = { ...p_zhou_idle, as: 'talk', dur: 6, look: 1, minFade: 0.35, keys: [{ t: 0, ...MSTAND, ...B, L, R: POINT }, { t: 0.5, head: [0.02, 0, 0], R: { ...POINT, t: [0.135, 1.125, 0.310], h: [-0.10, 0.56, 0.82] } }, { t: 1.0, head: [-0.05, 0.03, 0], R: { ...POINT, t: [0.165, 1.175, 0.295] } }, { t: 1.5, head: [0.02, 0.02, 0], R: { ...POINT, t: [0.165, 1.130, 0.305], h: [-0.05, 0.56, 0.82] } }, { t: 2.6, head: [-0.05, -0.03, 0.03], R }, { t: 4.8, head: [-0.03, 0.02, -0.02], R }], extra(P, t) { fingers(P, t, 'R', 0.6); } };
const gait = (c, b, q) => ({ ...c, keys: [{ ...c.keys[0], ...b, L: { ...c.keys[0].L, ...BOOK } }], extra(P, t, x) { c.extra(P, t, x); const n = cos(x.phase * PI * 2); add(P, 'chest', 0, -n * q * x.k, 0); } });
const p_zhou_walk = gait(CLIPS.m_walk, { spine: [0.045, 0, 0], chest: [0.075, 0, 0], neck: [0.21, 0, 0], head: [-0.06, 0, 0] }, 0.07), p_zhou_run = gait(CLIPS.m_run, {}, 0.08);

/* 畫皮：同一個人，太端正了 */
const XB = { hip: [0, 0, 0], hipR: [0, 0, 0], spine: [-0.010, 0, 0], chest: [-0.040, 0, 0], neck: [0.090, 0, 0], head: [-0.030, 0, 0] }, XR = { ...S, u: [0.22, -0.975, -0.02], f: [0.12, -0.985, 0.12], h: [0.02, -0.995, 0.08], p: [-0.98, -0.02, -0.10], fin: F([[0.06, 0.06, 0], [0.03, 0.04, 0], [0.03, 0.04, 0], [0.03, 0.04, 0], [0.03, 0.04, 0]]), foot: [0, 0, 0], fr: [0, 0.10, 0] }, XL = { ...BOOK, foot: [0, 0, 0], fr: [0, 0.10, 0] }, GRIN = { smile: 0.42 };
const p_zhoux_idle = { as: 'idle', loop: true, dur: 20, expr: GRIN, breathe: 0.12, look: 1, keys: [{ t: 0, ...MSTAND, ...XB, L: XL, R: XR }] };
const p_zhoux_turn = { dur: 5.2, out: 0.8, expr: GRIN, look: 0, breathe: 0.1, keys: [{ t: 0, ...MSTAND, ...XB, L: XL, R: XR }, { t: 1.6, neck: [0.09, 0.22, 0], head: [-0.03, 0.52, 0] }, { t: 2.4, neck: [0.09, 0.22, 0], head: [-0.03, 0.52, 0.30] }, { t: 3.4, neck: [0.09, 0.22, 0], head: [-0.03, 0.52, 0.30] }, { t: 5.2, neck: XB.neck, head: XB.head }] };
const p_zhoux_walk = { ...gait(CLIPS.m_walk, XB, 0.12), expr: GRIN, look: 1 };

/* 遇妖：帳冊先保住。驚：右手張開擋在眼前；逃：右手高舉；伏：右臂護頭；守：伸直手臂把人往身後攔 */
const o = { expr: { surprised: 0.7, sad: 0.2 } }, HUG = { ...S, ...BOOK, t: [0.110, 1.160, 0.180], clav: [0.06, 0.12] }, SHY = K.H([0.170, 1.420, 0.310], [0.84, -0.54, 0], [-0.06, 0.96, 0.10], [-0.20, 0.06, 0.97], 'palm', [0.12, 0.05]), LAST = { ...HUG }, R0 = K.relax(), fear = {
  startle: K.startle(HUG, SHY, o), panic: K.run(HUG, K.UPARM, K.LEAN, (P, c) => K.wave(P, c, [['R', PI]]), { step: 0.80 }), huddle: K.low(K.DUCK, LAST, K.CROWN, {}), peek: K.low(K.OUT, LAST, K.CROWN, { scan: 1, look: 0.35 }),
  relax: { ...R0, keys: R0.keys.map((k) => ({ ...k, L: { ...HUG, foot: R0.keys[0].L.foot } })) }, guard: K.ward(HUG, { ...K.PUSH, t: [0.100, 1.300, 0.420] }, { near: 'R', expr: { angry: 0.25 } }) }; fear.palm = fear.guard;
FEAR.zhou = {}; const all = {}; for (const k in fear) { all[`p_zhou_${k}`] = { ...fear[k], as: k }; FEAR.zhou[k] = `p_zhou_${k}`; } FEAR.zhoux = FEAR.zhou;
addClips({ p_zhou_idle, p_zhou_collar, p_zhou_talk, p_zhou_walk, p_zhou_run, p_zhoux_idle, p_zhoux_turn, p_zhoux_walk, ...all });
