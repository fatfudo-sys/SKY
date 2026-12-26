// 柳青霜、韓厲、血煞真人、畫皮使的站姿、小動作與走跑。數值用漣月的單位寫（ik.js 依體格換算）；左右手都以「往自己那側」為 +x。
//   p_liu_idle：身子往前壓，左手按著鞘口（scab），右手已經搭上劍柄。p_liu_nick：小動作。湊到嘴邊咬一下指甲，發現有人看，藏到背後。
import { addClips, add, drift, sm, CLIPS } from '../anim/clips.js';
import { MSTAND, fingers } from '../anim/clips_men.js';
import { WSTAND } from '../anim/clips_women.js';
import { K } from '../anim/clips_react.js';
import { SLOTS } from '../anim/ik.js';
const { sin, cos, PI, floor, max, abs } = Math, F = (a) => a.flat(), HAND = (t, e, h, p, fin = 'soft', clav = [0, 0.05]) => ({ ik: 1, t, e, h, p, fin, clav }), out = {};

/* ── 柳青霜 ── */
{
  const fL = { foot: [0.018, 0, 0.120], fr: [0, 0.16, 0], toe: 0, knee: [0.14, 0, 1] }, fR = { foot: [0.020, 0, -0.100], fr: [0, 0.52, 0], toe: 0, knee: [0.36, 0, 1] };
  const B = { hip: [0.006, -0.034, 0.028], hipR: [0.06, -0.10, 0], spine: [0.085, -0.02, 0], chest: [0.070, 0.02, 0], neck: [0.020, 0.06, 0], head: [-0.115, 0.05, 0.025] };
  const L = { ...WSTAND.L, ...HAND([0.170, 1.010, 0.110], [0.70, -0.20, -0.68], [-0.20, 0.55, 0.80], [-0.72, -0.10, 0.45], 'soft'), ...fL };
  const GRIP = { ...WSTAND.R, ...K.W([-0.118, 1.132, 0.226], [0.86, -0.46, 0.10], [0.26, -0.34, -0.90], [0.15, -0.90, 0.40], [0, 0.22]), ...fR };
  out.p_liu_idle = { as: 'idle', loop: true, dur: 18, scab: true, expr: { angry: 0.16 }, breathe: 1.1, look: 0.9, keys: [{ t: 0, ...WSTAND, ...B, L, R: GRIP }],
    extra(P, t) { const w = drift(t * 0.8), n = floor(t / 6), u = t / 6 - n, g = sm(0.5, 0.56, u) * (1 - sm(0.62, 0.72, u)); add(P, 'hip', w * 0.006, -0.004 * g, 0.012 * g); add(P, 'chest', 0.02 * g, 0, 0); add(P, 'head', 0.010 * drift(t, 4), 0.05 * drift(t * 0.6, 2), 0); add(P, 'R.fin', ...[0, 0, 0], ...[0, 1, 2, 3].flatMap((i) => [-0.35 * max(0, sin(u * 40 - i * 0.9)) * sm(0.1, 0.14, u) * (1 - sm(0.30, 0.34, u)), 0, 0])); } }; // 手指在劍柄上輪著敲
  const NIB = { ...WSTAND.R, ...HAND([0.034, 1.392, 0.186], [0.86, -0.50, -0.02], [-0.66, 0.70, -0.24], [-0.40, -0.16, -0.90], F([[0.36, 0.40, 0.10], [0.62, 0.86, 0], [0.86, 0.96, 0], [0.92, 0.98, 0], [0.94, 0.98, 0]]), [0.08, 0.10]), ...fR };
  const HIDE = { ...WSTAND.R, ...HAND([0.130, 1.030, -0.150], [0.86, 0.10, -0.50], [-0.70, -0.60, -0.38], [0.30, -0.10, -0.94], 'fist', [0, -0.06]), ...fR };
  const AWAY = { spine: [0.03, 0, 0], chest: [0.00, -0.04, 0], neck: [0.06, 0.10, 0], head: [-0.03, 0.34, 0.02] };
  out.p_liu_nick = { dur: 5.6, out: 0.6, scab: true, look: 0, breathe: 0.8, expr: {}, keys: [{ t: 0, ...WSTAND, ...B, L, R: GRIP }, { t: 0.9, ...B, head: [0.05, -0.02, -0.05], neck: [0.12, 0, 0], L, R: NIB }, { t: 2.5, ...B, head: [0.06, -0.06, -0.05], neck: [0.12, 0, 0], L, R: { ...NIB, t: [0.038, 1.389, 0.186] } }, { t: 2.85, ...B, chest: [-0.03, 0, 0], neck: [0.02, 0, 0], head: [-0.06, 0, 0], L, R: { ...NIB, t: [0.130, 1.300, 0.240] } }, { t: 3.3, ...AWAY, L, R: HIDE }, { t: 4.5, ...AWAY, head: [-0.05, 0.30, 0.04], L, R: HIDE }, { t: 5.6, ...B, L, R: GRIP }],
    extra(P, t) { const k = sm(0.9, 1.1, t) * (1 - sm(2.4, 2.6, t)); add(P, 'head', 0.014 * k * sin(t * 17), 0, 0); add(P, 'R.h', 0.05 * k * sin(t * 17), 0, 0); } };
  out.p_liu_talk = { ...out.p_liu_idle, as: 'talk', dur: 8, look: 1, minFade: 0.35, expr: { angry: 0.10 }, keys: [{ t: 0, ...WSTAND, ...B, L, R: GRIP }, { t: 1.4, head: [-0.02, 0.03, 0.02] }, { t: 2.2, head: [-0.14, 0.06, 0.05] }, { t: 5, head: [-0.10, 0.04, -0.02] }] };
  out.p_liu_guard = K.ward({ ...K.SEAL, t: [0.060, 1.240, 0.300] }, K.W([0.150, 1.260, 0.250], [0.86, -0.44, -0.20], [-0.14, 0.12, 0.98], [0, -0.98, 0.14]), { near: 'L', expr: { angry: 0.35 } }, { hip: [0, -0.080, 0.050], hipR: [0.06, -0.16, 0], spine: [0.09, -0.04, 0], chest: [0.06, -0.04, 0], neck: [0.00, 0.10, 0], head: [-0.10, 0.14, 0] }); out.p_liu_guard.as = 'sword_guard';
  const g = (c, q) => ({ ...c, scab: true, keys: c.keys.map((k) => ({ ...k, ...q })), extra(P, t, x) { c.extra(P, t, x); } });
  out.p_liu_walk = { ...g(CLIPS.w_walk, { spine: [0.055, 0, 0], chest: [0.040, 0, 0], neck: [0.03, 0, 0], head: [-0.07, 0, 0] }), gait: { speed: 1.5, step: 0.53, pow: 0.70 }, expr: {} };
}

/* ── 韓厲：縮著肩、弓著背，下巴收著，眼睛從底下往上看。右手一直摸著那半塊腰牌 ── */
{
  const fL = { foot: [0.030, 0, 0.060], fr: [0, 0.30, 0], toe: 0, knee: [0.22, 0, 1] }, fR = { foot: [0.024, 0, -0.060], fr: [0, 0.40, 0], toe: 0, knee: [0.26, 0, 1] };
  const B = { hip: [0.012, -0.050, -0.006], hipR: [0.10, 0.08, 0.012], spine: [0.150, 0, -0.016], chest: [0.190, -0.05, 0], neck: [0.170, 0.02, 0.02], head: [-0.170, -0.05, 0.060] };
  const HANG = { ...MSTAND.L, clav: [0.045, 0.10], u: [0.16, -0.96, 0.20], f: [0.02, -0.92, 0.38], h: [-0.06, -0.97, 0.22], p: [-0.86, 0.02, -0.50], fin: F([[0.30, 0.30, 0.05], [0.40, 0.62, 0.04], [0.46, 0.66, 0], [0.52, 0.70, -0.02], [0.56, 0.72, -0.05]]), ...fR };
  const RUB = { ...MSTAND.L, ...HAND([0.158, 0.985, 0.218], [0.86, -0.20, -0.46], [-0.50, -0.70, 0.50], [-0.56, -0.10, -0.80], F([[0.34, 0.30, 0.20], [0.40, 0.50, 0], [0.46, 0.56, 0], [0.54, 0.60, 0], [0.60, 0.62, 0]]), [0.04, 0.10]), ...fL };
  out.p_hanli_idle = { as: 'idle', loop: true, dur: 20, expr: { angry: 0.10 }, breathe: 1.2, look: 0.7, keys: [{ t: 0, ...MSTAND, ...B, L: RUB, R: HANG }],
    extra(P, t) { const w = drift(t * 0.5), n = floor(t / 5), u = t / 5 - n, d = [1, -1, 0.5, -0.7][n % 4], g = sm(0.30, 0.34, u) * (1 - sm(0.66, 0.74, u)) * d; add(P, 'hip', w * 0.008, 0, 0); add(P, 'neck', 0, 0.12 * g, 0); add(P, 'head', 0.02 * abs(g), 0.22 * g, 0.03 * g); add(P, 'L.t', 0.004 * sin(t * 2.1), 0.007 * cos(t * 2.1), 0); fingers(P, t, 'R', 1.8); } }; // 眼神很快地掃一邊，停住，再收回來
  const LOW = { spine: [0.16, 0, 0], chest: [0.20, 0, 0], neck: [0.30, -0.02, 0], head: [0.14, 0.03, 0.06] };
  out.p_hanli_plaque = { dur: 6.0, out: 0.7, look: 0, breathe: 0.8, expr: { sad: 0.35 }, keys: [{ t: 0, ...MSTAND, ...B, L: RUB, R: HANG }, { t: 1.0, ...B, ...LOW, L: { ...RUB, t: [0.158, 0.955, 0.235], h: [-0.72, -0.02, 0.69], p: [-0.30, 0.86, -0.40] }, R: HANG }, { t: 3.4, ...B, ...LOW, head: [0.15, 0.03, 0.10], L: { ...RUB, t: [0.158, 0.962, 0.235], h: [-0.72, -0.02, 0.69], p: [-0.30, 0.86, -0.40] }, R: HANG }, { t: 3.75, ...B, L: { ...RUB, t: [0.110, 0.985, 0.215], fin: 'fist' }, R: HANG }, { t: 4.8, ...B, head: [-0.20, 0.05, 0.03], L: { ...RUB, t: [0.110, 0.985, 0.215], fin: 'fist' }, R: HANG }, { t: 6.0, ...B, L: RUB, R: HANG }], extra(P, t) { fingers(P, t, 'R', 1); } }; // 低頭看那半塊牌，猛地攥住，抬眼
  out.p_hanli_talk = { ...out.p_hanli_idle, as: 'talk', dur: 7, look: 1, minFade: 0.35, keys: [{ t: 0, ...MSTAND, ...B, L: RUB, R: HANG }, { t: 1.6, head: [-0.10, 0.02, 0.10] }, { t: 3.4, head: [-0.20, -0.04, 0.03] }] };
  const KN = (t, e, a, x) => K.W(t, e, a, x, [0.04, 0.10]), low = { hip: [0, -0.150, 0.010], hipR: [0.12, -0.20, 0], spine: [0.20, -0.06, 0], chest: [0.16, -0.06, 0], neck: [0.02, 0.12, 0], head: [-0.24, 0.16, 0.05] };
  out.p_hanli_guard = { ...K.ward(KN([0.060, 1.215, 0.330], [0.84, -0.46, 0], [-0.10, -0.90, -0.40], [0.80, -0.10, 0.50]), KN([0.190, 1.060, 0.190], [0.86, -0.20, -0.46], [0.10, -0.72, -0.68], [0.60, -0.50, 0.60]), { carry: 1, expr: { angry: 0.30 } }, low), as: 'guard' };
  const slink = (base, q) => ({ ...CLIPS[base], expr: {}, keys: CLIPS[base].keys.map((k) => ({ ...k, ...q, L: { ...k.L, clav: [0.045, 0.10] }, R: { ...k.R, clav: [0.045, 0.10] } })) });
  out.p_hanli_walk = { ...slink('m_walk', { spine: [0.14, 0, 0], chest: [0.17, 0, 0], neck: [0.15, 0, 0], head: [-0.17, 0, 0.03] }), gait: { speed: 1.35, step: 0.46, pow: 0.70 } }; out.p_hanli_run = { ...slink('m_run', { spine: [0.24, 0, 0], chest: [0.20, 0, 0], neck: [0.04, 0, 0], head: [-0.26, 0, 0] }), carry: 1 };
}
/* ── 血煞真人：兩手慢慢張開，像在門口迎客 ── */
{
  const fL = { foot: [0.030, 0, 0.020], fr: [0, 0.26, 0], toe: 0, knee: [0.14, 0, 1] }, fR = { foot: [0.030, 0, -0.012], fr: [0, 0.26, 0], toe: 0, knee: [0.14, 0, 1] };
  const B = { hip: [0, -0.008, 0], hipR: [0, 0, 0], spine: [-0.020, 0, 0], chest: [-0.050, 0, 0], neck: [0.130, 0, 0], head: [-0.010, 0, 0] };
  const OP = (o = 0, y = 0) => ({ ...MSTAND.L, ...HAND([0.400 + o, 1.115 + y, 0.215], [0.62, -0.70, -0.36], [0.62, 0.04, 0.78], [-0.22, 0.90, 0.36], F([[0.12, 0.12, -0.1], [0.10, 0.16, 0.06], [0.14, 0.20, 0.01], [0.18, 0.24, -0.04], [0.22, 0.28, -0.10]]), [0.02, 0.06]) }), L = { ...OP(), ...fL }, R = { ...OP(), ...fR };
  out.p_xuesha_idle = { as: 'idle', loop: true, dur: 22, expr: { smile: 0.42 }, breathe: 0.8, look: 0.9, keys: [{ t: 0, ...MSTAND, ...B, L, R }], extra(P, t) { const w = drift(t * 0.35), b = sin(t * 0.55); add(P, 'hip', w * 0.005, 0, 0); for (const [s, k] of [['L', 0], ['R', 0.5]]) { const q = sin(t * 0.55 - k); add(P, s + '.t', 0.016 * q, 0.012 * q, 0); add(P, s + '.h', 0, 0.05 * q, 0); } add(P, 'head', 0.012 * b, 0, 0.035 * sin(t * 0.31)); fingers(P, t, 'L', 0.7); fingers(P, t + 1, 'R', 0.7); } };
  const CL = { ...MSTAND.L, ...HAND([0.030, 1.150, 0.250], [0.90, -0.42, -0.06], [-0.86, 0.34, 0.36], [-0.20, 0.50, -0.84], 'soft', [0, 0.10]) }, WAY = { ...MSTAND.R, ...HAND([0.480, 1.230, 0.230], [0.60, -0.76, -0.20], [0.86, 0.10, 0.50], [0.10, 0.94, 0.30], 'open', [0.04, 0.08]) };
  out.p_xuesha_greet = { dur: 6.4, out: 0.9, look: 0.6, breathe: 0.8, expr: { smile: 0.75 }, keys: [{ t: 0, ...MSTAND, ...B, L, R }, { t: 1.2, ...B, spine: [0.02, 0, 0], L: { ...CL, ...fL }, R: { ...CL, t: [0.036, 1.128, 0.226], ...fR } }, { t: 2.0, ...B, spine: [0.14, 0, 0], chest: [0.06, 0, 0], neck: [0.16, 0, 0], head: [0.02, 0, 0.04], L: { ...CL, ...fL }, R: { ...CL, t: [0.036, 1.128, 0.226], ...fR } }, { t: 3.4, ...B, chest: [-0.05, -0.14, 0], head: [-0.02, -0.10, 0.05], L: { ...CL, ...fL }, R: { ...WAY, ...fR } }, { t: 4.8, ...B, chest: [-0.05, -0.14, 0], head: [-0.02, -0.06, 0.07], L: { ...CL, ...fL }, R: { ...WAY, ...fR } }, { t: 6.4, ...B, L, R }] }; // 合掌欠身，再把手讓向一旁：請進
  out.p_xuesha_talk = { ...out.p_xuesha_idle, as: 'talk', dur: 9, look: 1, minFade: 0.35, keys: [{ t: 0, ...MSTAND, ...B, L, R }, { t: 3, head: [0.02, 0.03, 0.06], L: { ...OP(-0.06, 0.05), ...fL }, R }, { t: 6, head: [-0.01, -0.03, -0.03], L, R: { ...OP(-0.05, 0.04), ...fR } }] };
  out.p_xuesha_guard = { ...K.ward({ ...OP(0.02, 0.16), fin: 'open' }, { ...K.PUSH, t: [0.090, 1.290, 0.420], fin: 'open' }, { near: 'R', expr: { smile: 0.35 } }, { hip: [0, -0.045, 0], hipR: [0, 0.14, 0], spine: [-0.02, 0.04, 0], chest: [-0.05, 0.06, 0], neck: [0.12, -0.10, 0], head: [0.04, -0.12, 0.04] }), as: 'guard' };
  const A = (k) => ({ ...MSTAND.L, ...HAND([0.300, 0.990, 0.120], [0.80, -0.30, -0.52], [0.24, -0.62, 0.74], [-0.66, 0.40, 0.60], 'soft'), foot: k.foot, fr: k.fr, toe: k.toe, knee: k.knee });
  out.p_xuesha_walk = { ...CLIPS.m_walk, expr: { smile: 0.4 }, gait: { speed: 1.25, step: 0.50, pow: 0.72 }, keys: CLIPS.m_walk.keys.map((k) => ({ ...k, chest: [-0.045, 0, 0], neck: [0.12, 0, 0], head: [-0.01, 0, 0], L: A(k.L), R: A(k.R) })) };
}

/* ── 畫皮使：照著眼前的人擺，慢一拍。沒有人的時候，就掛在那裡，像一張忘了收的紙 ── */
{
  const mark = (c) => c.rig.map.head.userData, fL = { foot: [-0.006, 0, 0.012], fr: [0, 0.10, 0], toe: 0, knee: [0.02, 0, 1] }, fR = { foot: [-0.006, 0, -0.010], fr: [0, 0.10, 0], toe: 0, knee: [0.02, 0, 1] };
  const B = { hip: [0, 0.002, 0], hipR: [0, 0, 0], spine: [-0.010, 0, 0], chest: [-0.030, 0, 0], neck: [0.090, 0, 0], head: [0.000, 0, 0.140] }, LIMP = { ...WSTAND.L, ...HAND([0.300, 1.100, 0.110], [0.90, 0.10, -0.42], [0.10, -0.96, 0.26], [-0.10, -0.26, -0.96], F([[0.10, 0.10, 0], [0.16, 0.10, 0.04], [0.18, 0.12, 0], [0.20, 0.14, -0.03], [0.22, 0.16, -0.06]]), [0.05, 0.04]) }, L = { ...LIMP, ...fL }, R = { ...LIMP, ...fR };
  const COPY = ['clav', 'u', 'f', 'h', 'hq', 'ik', 't', 'e', 'fin'];
  /** 學人：把晚一拍的姿勢（主角的）鏡過來，疊在自己身上。m.copy = { P, w }，由 src/xx/49-fine-people.js 每幀寫 */
  const mime = (P, c) => { const m = mark(c).copy; if (!m || !(m.w > 0)) return; const A = m.P, S = SLOTS, w = m.w; for (const k of ['spine', 'chest', 'neck', 'head']) { const i = S[k][0]; P[i] += (A[i] - P[i]) * w; P[i + 1] += (-A[i + 1] - P[i + 1]) * w; P[i + 2] += (-A[i + 2] - P[i + 2]) * w; } for (const [a, b] of [['L', 'R'], ['R', 'L']]) for (const k of COPY) { const s = S[a + '.' + k], o = S[b + '.' + k]; if (!s || !o) continue; let g = 1; if (k === 'hq') { let d = 0; for (let j = 0; j < 4; j++) d += P[s[0] + j] * A[o[0] + j]; g = d < 0 ? -1 : 1; } for (let j = 0; j < s[1]; j++) P[s[0] + j] += (A[o[0] + j] * g - P[s[0] + j]) * w; } };
  const hold = (t) => { const n = floor(t / 4.2), u = t / 4.2 - n, v = [0, 1, -0.6, 0.35, -1][n % 5], z = [1, -0.6, 0.35, -1, 0][n % 5]; return v + (z - v) * sm(0.90, 0.97, u); }; // 停很久，忽然換一個角度
  out.p_huapi_idle = { as: 'idle', loop: true, dur: 21, expr: {}, breathe: 0.05, look: 0.5, keys: [{ t: 0, ...WSTAND, ...B, L, R }], extra(P, t, c) { const q = hold(t); add(P, 'head', 0, 0.16 * q, 0.13 * q - 0.06); add(P, 'chest', 0, 0.05 * q, 0); add(P, 'L.t', 0, 0.030 * q, 0.02 * q); add(P, 'R.t', 0, -0.030 * q, 0); add(P, 'spine', 0, 0, 0.020 * sin(t * 0.9)); add(P, 'chest', 0.006 * sin(t * 1.3), 0, 0.014 * sin(t * 0.9 - 0.7)); mime(P, c); } }; // 有風就晃：紙
  const CHIN = { ...WSTAND.R, ...HAND([-0.010, 1.400, 0.225], [0.86, -0.50, 0.04], [-0.40, 0.88, -0.24], [-0.36, -0.10, -0.93], F([[0.40, 0.30, 0.05], [0.42, 0.46, 0], [0.46, 0.50, 0], [0.52, 0.52, 0], [0.56, 0.54, 0]]), [0.06, 0.10]), ...fR }, TOP = { ...CHIN, t: [-0.020, 1.600, 0.240], h: [-0.40, 0.90, 0.14], p: [-0.30, -0.10, -0.95], clav: [0.12, 0.12] }, SIDE = { ...CHIN, t: [0.300, 1.360, 0.300], h: [0.10, 0.86, 0.50], p: [-0.60, 0.40, 0.60] };
  const U = { ...B, neck: [0.03, 0, 0], head: [-0.12, 0, 0] }, S2 = { ...B, neck: [0.10, 0, 0], head: [0.03, 0.12, 0.22] };
  out.p_huapi_peel = { dur: 8.0, out: 0.8, look: 0, breathe: 0.05, expr: {}, keys: [{ t: 0, ...WSTAND, ...B, L, R }, { t: 0.9, ...B, head: [0.02, 0, 0], L, R: CHIN }, { t: 1.2, ...B, head: [0.02, 0, 0], L, R: CHIN }, { t: 2.3, ...U, L, R: TOP }, { t: 3.0, ...S2, L, R: SIDE }, { t: 4.8, ...S2, head: [0.03, -0.12, -0.20], L, R: SIDE }, { t: 5.5, ...U, head: [-0.02, 0, 0], L, R: TOP }, { t: 6.5, ...B, head: [0.02, 0, 0], L, R: CHIN }, { t: 6.8, ...B, head: [0.02, 0, 0], L, R: CHIN }, { t: 8.0, ...B, L, R }],
    extra(P, t, c) { mark(c).peel = { p: sm(1.15, 2.35, t) * (1 - 0.94 * sm(2.35, 2.9, t)) * (1 - sm(5.2, 5.5, t)), hand: sm(2.30, 2.7, t) * (1 - sm(5.2, 5.6, t)) }; } }; // 捏住下巴的紙邊往上揭，拿開；底下那張臉歪著頭看你；手再往下一抹，又是空的
  out.p_huapi_talk = { ...out.p_huapi_idle, as: 'talk', look: 1, minFade: 0.35 };
  out.p_huapi_guard = { ...K.ward({ ...K.PUSH, t: [0.110, 1.250, 0.330], fin: 'flat' }, { ...K.PUSH, t: [0.080, 1.420, 0.300], fin: 'flat', p: [-0.86, -0.20, 0.40] }, { near: 'L', expr: {} }, { hip: [0, -0.04, 0], hipR: [0, -0.30, 0], spine: [0, -0.10, 0], chest: [-0.02, -0.10, 0], neck: [0.09, 0.20, 0], head: [0, 0.28, 0.16] }), as: 'guard' };
  const W = (k) => ({ ...LIMP, foot: k.foot, fr: k.fr, toe: k.toe, knee: k.knee }); out.p_huapi_walk = { ...CLIPS.w_walk, expr: {}, keys: CLIPS.w_walk.keys.map((k) => ({ ...k, chest: [-0.02, 0, 0], head: [0, 0, 0.12], L: W(k.L), R: W(k.R) })), extra(P, t, c) { CLIPS.w_walk.extra(P, t, c); const n = cos(c.phase * PI * 2); add(P, 'chest', 0, 0, 0.05 * n * c.k); add(P, 'head', 0, 0, -0.06 * n * c.k); } };
}
addClips(out); void MSTAND; void fingers; void cos; void PI; void abs;
