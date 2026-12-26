// 各人自己的遇妖身段（共用的在 anim/clips_react.js）。FEAR[誰] = { 動作名: 片段 }，由 forms/people.js 掛到體格上。
//   阿蓮：先護住茶壺。驚：壺摟進懷裡、一手掩口；逃：左手抱壺、右手高舉；伏：壺護在懷裡、一手抱頭；鬆：先看壺還在不在，再按心口笑。傘留在背後，不拖地。
//   蘇清荷：左手扶穩腰間的小圓（丹爐），右掌推出。白芷：扇子張開擋在身前，左手捏訣。林岫：劍橫在眉側、劍指貼刃。阿武：刀斜在身前，掌根抵住刀背。
import { addClips, add } from '../anim/clips.js';
import { K } from '../anim/clips_react.js';
import { PALM, SIDE } from './clips_mei.js';
import { UNDER } from './clips_su.js';
import { HOLD } from './clips_bai.js';
const { H, W, B, F, S, startle, run, low, relax, ward, wave } = K, pot = { carry: 2 };
const HUG = { ...S, ...PALM, t: [0.050, 1.105, 0.205], h: [-0.90, 0.02, 0.40], clav: [0.06, 0.12] }, MOUTH = H([0.050, 1.290, 0.215], [0.84, -0.54, 0.05], [-0.62, 0.78, 0.06], [-0.40, -0.26, -0.88], 'soft', [0.08, 0.10]);
const HIGH = { ...K.UPARM, t: [0.200, 1.610, 0.080] }, LID = { ...S, ...SIDE, t: [0.040, 1.215, 0.225], h: [-0.86, -0.10, 0.50], p: [-0.10, -0.96, -0.26] };
/** 長裙：兩膝跪下縮成一團，裙子自然鋪開（蹲著的話裙片會被膝蓋頂穿） */
const KNEE = { hip: [0, -0.545, -0.165], kn: [F(-0.010, 0.05, -0.30, 1.1, 0.04, [0.06, -0.5, 1], -0.7), F(-0.008, 0.05, -0.33, 1.1, 0.04, [0.06, -0.5, 1], -0.7)], minFade: 0.45, ground: 0.012, ...pot }, LAP = { ...HUG, t: [0.030, 1.125, 0.225] };
const lian = {
  startle: startle(HUG, MOUTH, { ...pot, expr: { surprised: 0.85, sad: 0.15 } }),
  panic: run(HUG, HIGH, K.LEAN, (P, c) => { wave(P, c, [['R', Math.PI]]); add(P, 'L.t', 0, 0.010 * Math.cos(c * 2), 0); }, { ...pot, step: 0.72 }),
  huddle: low({ ...K.DUCK, hip: KNEE.hip, hipR: [0.10, 0, 0], spine: [0.50, 0, 0] }, LAP, K.CROWN, KNEE), peek: low({ ...K.OUT, hip: [0, -0.545, -0.165] }, LAP, K.CROWN, { ...KNEE, scan: 1, look: 0.35 }),
};
{ const R = relax(pot), [a] = R.keys, L = { ...S, ...PALM, foot: a.L.foot }, r = (x) => ({ ...S, ...x, foot: a.R.foot }); lian.relax = { ...R, expr: { smile: 0.45 }, keys: [
  { ...a, L: { ...L, t: [0.055, 1.120, 0.225] }, R: r(LID) }, { t: 0.5, neck: [0.16, 0.04, 0], head: [0.20, 0.10, 0.04], R: r(LID) }, { t: 0.9, neck: [0.16, 0.04, 0], head: [0.20, 0.08, 0.02], R: r({ ...LID, t: [0.045, 1.245, 0.222] }) }, { t: 1.5, spine: [0.02, 0, 0], chest: [-0.06, 0, 0], neck: [0.08, 0, 0], head: [-0.05, 0.02, 0.07], R: r({ ...K.HEART, t: [0.035, 1.275, 0.165] }) }, { t: 2.7, chest: [-0.03, 0, 0], head: [0, 0.03, -0.05], R: r(K.HEART) }, { t: 3.6, ...B([0, -0.008, 0], [0, 0, 0], [0, 0, 0], [-0.02, 0, 0], [0.08, 0, 0], [0, 0, -0.04]), L, R: r(SIDE) }] }; }
const su = { palm: ward({ ...S, ...UNDER }, { ...K.PUSH, t: [0.020, 1.340, 0.440] }, { expr: { angry: 0.22 }, near: 'R' }, { ...K.SIDEON, hipR: [0.04, 0.24, 0], spine: [0.03, 0.08, 0], chest: [-0.01, 0.08, 0], neck: [0.04, -0.14, 0], head: [0, -0.20, 0] }) }; su.guard = su.palm;
const bai = { palm: ward({ ...S, ...HOLD, ...K.SEAL, t: [0.070, 1.240, 0.215] }, H([0.120, 1.245, 0.370], [0.80, -0.60, -0.05], [-0.16, 0.92, 0.26], [-0.10, -0.20, 0.97], 'fist', [0, 0.12]), { fan: 1, near: 'R', expr: { smile: 0.30 } }, { ...K.SIDEON, hipR: [0.02, 0.22, -0.02], spine: [0, 0.08, 0.02], chest: [-0.03, 0.10, 0], neck: [0.05, -0.14, 0], head: [0.03, -0.20, -0.04] }) }; bai.guard = bai.palm;
const lin = { sword_guard: ward({ ...K.SEAL, t: [0.060, 1.300, 0.330], h: [-0.10, 0.60, 0.80] }, W([0.165, 1.235, 0.245], [0.92, -0.26, -0.20], [0.62, 0.04, 0.78], [0.05, -0.98, 0], [0.08, 0]), { expr: { angry: 0.18 }, near: 'L' }) };
const awu = { saber_guard: ward({ ...K.PUSH, t: [0.020, 1.225, 0.300], h: [-0.30, 0.88, 0.30] }, W([0.215, 1.130, 0.210], [0.88, -0.36, -0.30], [0.42, 0.66, 0.62], [-0.20, -0.60, 0.78]), { expr: { angry: 0.42 } }) };
export const FEAR = {}; const all = {}; for (const [w, C] of Object.entries({ lian, su, bai, lin, awu })) { FEAR[w] = {}; for (const k in C) { const n = `p_${w}_${k}`; all[n] = { ...C[k], as: k }; FEAR[w][k] = n; } }
addClips(all);
