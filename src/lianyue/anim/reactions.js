// 應對動作：墜落（循環）、閃避、受擊。移動與高度由遊戲控制，動作只給姿勢；手持兵器時手臂沿用該類別行走的持法。
import { CLIPS, addClips, tip } from './clips.js';
import { SLOTS } from './ik.js';
import './stance.js';
const { sin } = Math;
const OPEN = { L: { clav: [0.05, 0.05], u: [0.86, 0.10, 0.10], f: [0.84, 0.34, 0.30], h: [0.92, 0.14, 0.24], p: [0.12, -0.94, 0.2], ik: 0, fin: 'open' }, R: { clav: [0.05, 0], u: [0.90, -0.12, -0.08], f: [0.86, 0.16, 0.34], h: [0.92, 0.04, 0.26], p: [0.08, -0.96, 0.2], ik: 0, fin: 'soft' } };
const GUARD = { L: { clav: [0, 0.08], u: [0.62, -0.62, 0.36], f: [-0.10, 0.18, 0.94], h: [-0.35, 0.72, 0.52], p: [-0.45, -0.40, 0.76], ik: 0, fin: 'soft' }, R: { clav: [0, 0], u: [0.74, -0.40, -0.50], f: [0.80, -0.20, -0.44], h: [0.88, 0.02, -0.38], p: [0.05, -0.98, 0], ik: 0, fin: 'open' } };
/** 手臂 + 身體與腳：腳的欄位併進同側手臂那一格 */
const key = (t, arms, { fL, fR, ...body }) => ({ t, ...body, hold: arms.hold, L: { ...arms.L, ...fL }, R: { ...arms.R, ...fR } });
const clean = (k) => { if (!k.hold) delete k.hold; return k; };

const make = (stand, spread, guard) => {
  const F = { hip: [0, 0.05, 0], hipR: [0.10, 0.16, 0.02], spine: [0.03, -0.05, 0], chest: [0.02, -0.06, 0], neck: [0.05, 0, 0], head: [0.10, -0.03, 0.02], fL: { foot: [0.010, 0.120, -0.190], fr: [0.95, 0.12, 0], toe: 0.10, knee: [0.10, 0, 1] }, fR: { foot: [-0.005, 0.330, 0.060], fr: [0.70, 0.06, 0], toe: 0.12, knee: [0.08, 0, 1] } };
  const D = { hip: [0, -0.150, 0.030], hipR: [0.24, -0.20, 0], spine: [0.12, -0.10, 0], chest: [0.08, -0.12, 0], neck: [-0.12, 0.16, 0], head: [-0.16, 0.18, 0], fL: tip(0.012, 0.230, 0.16, 0.10), fR: tip(0.016, -0.250, 0.62, 0.35) };
  const S0 = { hip: [0, -0.012, 0], hipR: [0, 0.02, 0], spine: [0, 0, 0], chest: [-0.03, 0, 0], neck: [0.03, 0, 0], head: [0.03, 0, 0], fL: tip(0.010, 0.080, 0, 0.12), fR: tip(0.012, -0.070, 0, 0.30) };
  const H = { hip: [-0.012, -0.055, -0.060], hipR: [-0.05, 0.16, -0.04], spine: [0.10, 0.10, -0.05], chest: [0.12, 0.14, -0.06], neck: [0.10, -0.06, 0.04], head: [0.12, -0.10, 0.08], fL: tip(0.010, 0.080, 0, 0.12), fR: tip(0.012, -0.190, 0.10, 0.35) };
  return {
    fall: { loop: true, dur: 8, expr: { surprised: 0.10 }, breathe: 0.4, look: 0.7, minFade: 0.3, ground: -0.8, flair: 0.5, wind: [0, 1.5, 0], keys: [clean(key(0, spread, F))],
      extra(P, t) { const y = sin(t * 2.36), d = sin(t * 2.36 - 0.9), a = (k, i, v) => { P[SLOTS[k][0] + i] += v; }; a('hip', 1, y * 0.010); a('chest', 0, -d * 0.02); a('L.foot', 2, d * 0.016); a('R.foot', 2, -y * 0.014); a('L.fr', 0, y * 0.04); a('R.fr', 0, d * 0.04); a('L.u', 1, d * 0.04); a('R.u', 1, y * 0.04); a('L.f', 1, y * 0.05); a('R.f', 1, d * 0.05); } },
    dodge: { dur: 0.56, cancel: 0.34, fade: 0.08, out: 0.30, flair: 0.6, look: 0, breathe: 0, lag: 0.25, expr: { angry: 0.15 }, keys: [clean(key(0, stand, S0)), clean(key(0.10, guard, D)), clean(key(0.32, guard, { ...D, hip: [0, -0.158, 0.040] })), clean(key(0.56, stand, S0))] },
    hurt: { dur: 0.52, cancel: 0.26, fade: 0.06, out: 0.35, flair: 0.4, look: 0, breathe: 0, lag: 0.35, expr: { sad: 0.55, blink: 0.35 }, keys: [clean(key(0, stand, S0)), clean(key(0.09, guard, H)), clean(key(0.20, guard, { ...H, hip: [-0.010, -0.050, -0.050] })), clean(key(0.52, stand, S0))] },
  };
};
const arms = (n) => { const { L, R, hold } = CLIPS[n].keys[0]; return { L, R, hold }; };
const list = make(arms('walk_held'), OPEN, GUARD);
for (const k of ['sword', 'saber', 'long', 'glaive', 'staff', 'cane', 'fist']) { const a = arms(`${k}_walk`); for (const [n, c] of Object.entries(make(a, a, a))) list[`${k}_${n}`] = c; }
addClips(list);
