// 招式的寫法：手臂用「從肩膀往哪個方向伸、伸多長」，兵器用「尖端與刃口朝哪裡」，都以角色座標（+X 角色左側、+Z 前方、不隨軀幹扭轉）描述。
// 每一幀再換算成胸腔座標的 IK 目標，所以腰怎麼擰，刃線都照著設計好的弧走；手永遠繞著肩膀畫弧，不會伸過頭。
import * as GX from '../gl/index.js';
import { SLOTS, TILT, footPivot } from './ik.js';
const V3 = GX.Vector3, Q4 = GX.Quaternion, { abs, min, max, atan2, sqrt, PI } = Math, clamp = GX.MathUtils.clamp, X = new V3(1, 0, 0);
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], neg = (a) => [-a[0], a[1], a[2]];

/** 手臂：d 肩→手的方向、n 伸展程度（1＝打直）、o 其他欄位（e 手肘朝向＝該側向外為 +X 的胸腔座標、clav、fin） */
const arm = (d, n, o = {}) => ({ d, n, ...o });
/** 右手持械：blade 尖端朝向、edge 刃口朝向（省略＝順著手臂伸出的方向，手腕最自然） */
export const wield = (d, n, blade, edge, o) => arm(d, n, { blade, edge, ...o });
/** 空手（或拳套）：h 手指方向、p 掌心朝向 */
export const hand = (d, n, h, p, o) => arm(d, n, { h, p, ...o });
/* 腳：x、z 是整個腳掌踩平時踝的位置（外、前），a 踮起、yaw 外八、k 膝朝外。前掌是支點，踮腳與轉腳時前掌都釘在原地 */
const BALL = 0.086;
export const flat = (x, z, yaw = 0.1, k = 0.1) => lift(x, 0, z, 0, yaw, k);
export const heel = (x, z, a, yaw = 0.3, k = 0.3) => lift(x, 0, z, a, yaw, k);
export const lift = (x, y, z, a = 0.2, yaw = 0.1, k = 0.1) => ({ foot: [x + BALL * Math.sin(yaw), y, z + BALL * Math.cos(yaw)], fr: [a, yaw, 0], toe: -max(0, a) * (y ? 0.25 : 0.8), knee: [k, 0, 1] });
function side(S, { d, n, blade, edge, h, p, ...o }) {
  const m = S === 'R' ? neg : (a) => a, out = { ...o }; if (d) { out.u = norm(m(d)); out.t = [n, 0, 0]; }
  if (blade) { const a = norm(m(blade)), e = norm(m(edge || d)), k = dot(e, a); out.h = norm(e.map((x, i) => x - a[i] * k)); out.p = a; } else if (h) { out.h = m(h); out.p = m(p); }
  return out;
}
/**
 * strike({ dur, cancel, swing, hit, ... }, keys)：把好讀的關鍵姿勢編成動作片段。
 * 每個關鍵：{ t, hip:[x,y,z], yaw:[骨盆, 軀幹], pitch:[骨盆, 軀幹], roll:[骨盆, 軀幹], turn, R, L, fR, fL, hold, neck, head }
 *   yaw 為正＝轉向角色左側；fR、fL 是腳的欄位；頭會自動看向前方，head 只寫額外的偏轉
 */
export function strike(o, keys) {
  const list = keys.map((k) => {
    const { t, yaw, pitch, roll, R, L, fR, fL, ...rest } = k, out = { t, ...rest }; if (yaw || pitch || roll) { const y = yaw || [0, 0], p = pitch || [0, 0], r = roll || [0, 0]; out.hipR = [p[0], y[0], r[0]]; out.spine = [p[1] * 0.45, y[1] * 0.45, r[1] * 0.5]; out.chest = [p[1] * 0.55, y[1] * 0.55, r[1] * 0.5]; }
    out.R = { ...(R && side('R', R)), ...fR }; out.L = { ...(L && side('L', L)), ...fL }; return out;
  });
  const first = list[0]; first.neck ||= [0, 0, 0]; first.head ||= [0, 0, 0]; for (const S of ['L', 'R']) { first[S].ik = 1; first[S].e ||= [0.85, -0.45, -0.15]; first[S].clav ||= [0, 0]; first[S].knee ||= [0.14, 0, 1]; }
  const SETTLE = 0.06; list.push({ ...list.at(-1), t: o.dur + SETTLE }); // 收勢的最後站定一下：腳在換回待機前就已踩實，不會帶著速度衝進地面
  const { hit, armed = true, ...x } = { ...o, dur: o.dur + SETTLE }; return { out: 0.4, fade: 0.16, flair: 0.7, look: 0, breathe: 0, lag: 0.3, whirl: true, expr: { angry: 0.25 }, events: [[hit, 'attack:hit']], ...x, armed, keys: list, extra: (P, t, ctx) => solve(P, ctx, armed) };
}

const E = new GX.Euler(), v = Array.from({ length: 10 }, () => new V3()), q = Array.from({ length: 9 }, () => new Q4()), M = new GX.Matrix4();
const eul = (P, k, out) => { const o = SLOTS[k][0]; return out.setFromEuler(E.set(P[o], P[o + 1], P[o + 2], 'YXZ')); };
const basis = (a, b, out) => { const y = v[8].copy(b).addScaledVector(a, -b.dot(a)).normalize(); return out.setFromRotationMatrix(M.makeBasis(a, y, v[9].crossVectors(a, y))); };
/** 頭留在目標上：軀幹轉多少，頸與頭就轉回多少；轉身太多時放開，再從另一側甩回來 */
function spot(d) { const lim = 1.15, a = abs(d = d - 2 * PI * Math.round(d / (2 * PI))); return a < lim ? d : Math.sign(d) * lim * (PI - a) / (PI - lim); }
export const TILT_MAX = 0.62;
export function solve(P, { solver }, armed) {
  const o = (k) => SLOTS[k][0], body = eul(P, 'hipR', q[0]).multiply(eul(P, 'spine', q[1])).multiply(eul(P, 'chest', q[2]));
  { const s = (i) => P[o('hipR') + i] + P[o('spine') + i] + P[o('chest') + i], y = spot(-s(1) - P[0]), p = -0.8 * s(0), r = -0.5 * s(2); for (const [k, w] of [['neck', 0.4], ['head', 0.6]]) { P[o(k)] += p * w; P[o(k) + 1] += y * w; P[o(k) + 2] += r * w; } }
  for (const S of ['L', 'R']) { // 前掌位置 → 踝位置；一離地就先抬起來，不貼著地面拖
    const f = o(S + '.foot'), r = o(S + '.fr'), y = max(0, P[f + 1]), [dy, dz] = footPivot(P[r]), k = dz - BALL; P[f] += k * Math.sin(P[r + 1]); P[f + 1] = y + 0.016 * (1 - Math.exp(-y / 0.006)) + dy; P[f + 2] += k * Math.cos(P[r + 1]);
  }
  const { J, l } = solver;
  for (const S of ['L', 'R']) {
    const g = S === 'L' ? 1 : -1, C = q[3].copy(body).invert(); if (g < 0) C.set(C.x, -C.y, -C.z, C.w); // 角色座標 → 胸腔座標（該側鏡射）
    const u = o(S + '.u'), dir = v[0].set(P[u], P[u + 1], P[u + 2]).normalize().applyQuaternion(C), n = P[o(S + '.t')], c = o(S + '.clav'); P[u] = dir.x; P[u + 1] = dir.y; P[u + 2] = dir.z;
    const K = solver.clav(P[c], P[c + 1], dir, q[4]), S0 = v[1].copy(J.L_upperArm).sub(J.L_shoulder).applyQuaternion(K).add(J.L_shoulder), L = (l.u + l.f) * clamp(n, 0.2, 0.998); P[o(S + '.t')] = S0.x + dir.x * L; P[o(S + '.t') + 1] = S0.y + dir.y * L; P[o(S + '.t') + 2] = S0.z + dir.z * L;
    const w = o(S + '.hq'), H = q[5].copy(C).multiply(q[6].set(P[w], P[w + 1], P[w + 2], P[w + 3]).normalize());
    if (armed && g < 0) { // 兵器：刃口 e、尖端 a 已定，選一個柄在掌中的斜度讓手腕最順
      const e = o(S + '.e'), pole = v[2].set(P[e], P[e + 1], P[e + 2]); pole.addScaledVector(dir, -pole.dot(dir)).normalize(); const ca = (l.u * l.u + L * L - l.f * l.f) / (2 * l.u * L), el = v[3].copy(dir).multiplyScalar(l.u * ca).addScaledVector(pole, l.u * sqrt(max(0, 1 - ca * ca))), f = v[4].copy(dir).multiplyScalar(L).sub(el).normalize();
      const ed = v[5].copy(X).applyQuaternion(H), tip = v[6].set(0, 1, 0).applyQuaternion(H), x = f.dot(ed), y = f.dot(tip), k = min(1, Math.hypot(x, y) / 0.5), tilt = TILT + (clamp(atan2(y, max(x, 0.05)), 0.05, TILT_MAX) - TILT) * k, ct = Math.cos(tilt), st = Math.sin(tilt); P[o('tilt')] = tilt;
      const h = v[7].copy(ed).multiplyScalar(ct).addScaledVector(tip, st), th = v[2].copy(tip).multiplyScalar(ct).addScaledVector(ed, -st); basis(h, v[3].copy(h).cross(th), H);
    }
    P[w] = H.x; P[w + 1] = H.y; P[w + 2] = H.z; P[w + 3] = H.w;
  }
}
