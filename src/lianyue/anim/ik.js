// 姿勢參數 → 骨骼旋轉。姿勢用「方向」與「目標點」描述（手臂：上臂/前臂/手指方向；腿：踝位置），
// 左右手皆以「左手座標」(+X 向外) 撰寫，右側自動鏡射，因此對稱姿勢左右數值相同。
import * as GX from '../gl/index.js';
import { JOINTS } from '../core/anatomy.js';
const V3 = GX.Vector3, Q4 = GX.Quaternion, clamp = GX.MathUtils.clamp;

/** 參數表：名稱 → 維度。hip 以靜止為 0（公尺），*R/spine/chest/neck/head 為歐拉角(弧度) */
const SIDE = {
  clav: 2,              // 鎖骨 [抬, 前]（另有依上臂仰角的自動抬肩）
  u: 3, f: 3,           // 上臂、前臂方向（胸腔座標）
  hq: 4, h: 3,          // 手的朝向（四元數，由姿勢裡的 h 手指方向 + p 掌心朝向換算）；h = 程序層對手指方向的附加位移
  ik: 1, t: 3, e: 3,    // 手腕 IK 權重、目標（胸腔的靜止世界座標）、手肘朝向
  fin: 15,              // 五指 [根部彎曲, 末節彎曲, 張開] × 5
  foot: 3, fr: 3, toe: 1, knee: 3, // 踝位移(靜止為 0, 根座標)、腳 [俯(+趾尖向下), 外八, 內翻]、趾、膝朝向
};
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
export const SLOTS = {}, ANGLE = []; let _n = 0;
const slot = (k, d) => { SLOTS[k] = [_n, d]; _n += d; };
slot('turn', 1); for (const k of ['hip', 'hipR', 'spine', 'chest', 'neck', 'head']) slot(k, 3);
for (const s of ['L', 'R']) for (const k in SIDE) slot(`${s}.${k}`, SIDE[k]);
slot('hold', 4); // 持械：[副手扶柄 0..1, 副手沿柄位移, 主手沿柄位移（公尺，兵器座標）, 拄地 0..1]
slot('tilt', 1); // 柄斜過掌心的角度（出招時劍順著前臂遞出，柄會更斜，手腕才不會折）
export const SIZE = _n; ANGLE.push(SLOTS.turn[0], SLOTS.hipR[0], SLOTS['L.fr'][0], SLOTS['R.fr'][0]); // 會整圈轉的角度：過場時取最短的那一邊（旋身、空翻）

export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
/** 手勢庫：[根部彎曲, 末節彎曲, 張開(+ 往小指側)]；拇指：[對掌, 屈向食指, 外展] */
export const HANDS = {
  relaxed: [[0.10, 0.10, 0], [0.06, 0.16, -0.05], [0.20, 0.26, 0], [0.30, 0.32, 0.03], [0.34, 0.34, 0.08]],
  soft: [[0.16, 0.16, 0], [0.16, 0.22, -0.03], [0.28, 0.32, 0], [0.36, 0.38, 0.02], [0.40, 0.40, 0.05]],
  rest: [[0.26, 0.22, -0.30], [0.30, 0.36, 0.09], [0.42, 0.46, 0.02], [0.52, 0.52, -0.06], [0.60, 0.54, -0.16]], // 男性垂手：四指併攏、由食指到小指漸彎
  open: [[-0.05, 0, -0.1], [-0.06, 0.04, -0.12], [-0.02, 0.05, 0], [0.02, 0.06, 0.08], [0.04, 0.06, 0.20]],
  flat: [[0.12, 0.18, 0.1], [0.0, 0.05, 0.0], [0.0, 0.05, 0], [0.0, 0.05, 0.02], [0.0, 0.05, 0.04]],
  palm: [[0.05, 0.12, 0], [-0.14, 0.10, -0.05], [-0.10, 0.10, 0], [-0.08, 0.12, 0.03], [-0.05, 0.14, 0.09]],
  orchid: [[0.55, 0.40, 0], [-0.10, 0.16, -0.10], [0.86, 0.50, 0.0], [0.02, 0.24, 0.05], [-0.26, 0.16, 0.20]], // 蘭花指
  sword: [[0.95, 0.75, 0], [0.0, 0.03, 0.03], [0.0, 0.03, -0.03], [1.35, 1.45, -0.02], [1.40, 1.45, -0.04]], // 劍指
  fist: [[0.75, 0.70, 0], [1.30, 1.45, 0], [1.35, 1.45, 0], [1.35, 1.45, 0], [1.35, 1.40, 0]],
  mudra: [[0.52, 0.40, 0], [0.98, 0.80, 0.0], [0.24, 0.22, 0.0], [0.10, 0.16, 0.05], [0.02, 0.12, 0.14]], // 定印：拇食相捻
  cup: [[0.30, 0.20, -0.1], [0.24, 0.30, -0.10], [0.28, 0.34, 0], [0.32, 0.36, 0.06], [0.36, 0.36, 0.14]],
};

/** 人類可讀的姿勢物件 → [[參數名, 起點, 值]...]；B = 左右相同。
 *  mem 記住每隻手上一個關鍵姿勢的 h/p/四元數：只寫其中一個時沿用另一個，並讓四元數走最短路徑 */
export function flatten(pose, mem = {}) {
  const out = []; const put = (k, v) => { const s = SLOTS[k]; if (!s) throw new Error('unknown slot ' + k); if (k.endsWith('.fin') && typeof v === 'string') v = HANDS[v].flat(); if (typeof v === 'number') v = [v]; out.push([k, s[0], v]); };
  for (const k in pose) { const v = pose[k]; if (k === 'L' || k === 'R' || k === 'B') { for (const s of k === 'B' ? ['L', 'R'] : [k]) {
    for (const j in v) if (j !== 'h' && j !== 'p') put(`${s}.${j}`, v[j]);
    if (v.h || v.p) { const m = mem[s] || (mem[s] = {}); m.h = v.h || m.h; m.p = v.p || m.p; const Q = frame(new V3(...m.h), new V3(...m.p), new Q4()); if (m.q && m.q.dot(Q) < 0) Q.set(-Q.x, -Q.y, -Q.z, -Q.w); m.q = Q; put(`${s}.hq`, Q.toArray()); }
  } } else put(k, v); }
  return out;
}

const _E = new GX.Euler(), _M = new GX.Matrix4(), v = Array.from({ length: 14 }, () => new V3()), q = Array.from({ length: 12 }, () => new Q4());
/** 右手持械的手勢：a 兵器尖端朝向、e 刃口朝向（角色座標，+X 為角色左側），回傳姿勢用的 {h, p}。TILT：柄斜過掌心的角度 */
export const TILT = 0.18;
export function hilt(a, e) {
  const A = new V3(-a[0], a[1], a[2]).normalize(), E = new V3(-e[0], e[1], e[2]); E.addScaledVector(A, -E.dot(A)).normalize(); const c = Math.cos(TILT), n = Math.sin(TILT);
  const h = E.clone().multiplyScalar(c).addScaledVector(A, n), t = A.clone().multiplyScalar(c).addScaledVector(E, -n); return { h: h.toArray(), p: h.clone().cross(t).toArray() };
}

/** 主軸 a、輔軸 b（正交化）→ 旋轉：把 (a0,b0) 轉到 (a,b) */
function frame(a, b, out) { const x = v[11].copy(a).normalize(), y = v[12].copy(b).addScaledVector(x, -b.dot(x)); if (y.lengthSq() < 1e-10) y.set(-x.y, x.x, 0); y.normalize(); return out.setFromRotationMatrix(_M.makeBasis(x, y, v[13].crossVectors(x, y))); }

/** 軟性伸展上限：接近打直時漸進，避免膝蓋「啪」地鎖死 */
const max = Math.max, reach = (d, m, soft) => { const a = m * (1 - soft); return d <= a ? d : a + (m - a) * (1 - Math.exp(-(d - a) / (m - a))); };

export class PoseSolver {
  constructor(rig) {
    this.rig = rig; this.soft = 0.003; const J = rig.rest, m = rig.map, s = (a, b) => J[b].clone().sub(J[a]); this.J = J;
    // 動作一律用漣月的尺寸書寫；其他體格在這裡換算（手臂目標以肩為原點乘臂長比，骨盆與腳乘腿長比）
    this.F = rig.form || null; if (this.F) { const [a, b] = [JOINTS.L_shoulder, JOINTS.L_upperArm]; this.hs = new V3(...a); this.hu = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); this.legMin = 0.17 * this.F.legK; } else this.legMin = 0.17;
    const dU = s('L_upperArm', 'L_forearm'), dF = s('L_forearm', 'L_hand'), dT = s('L_thigh', 'L_calf'), dC = s('L_calf', 'L_foot');
    this.l = { u: dU.length(), f: dF.length(), t: dT.length(), c: dC.length() }; this.d = { u: dU.normalize(), f: dF.normalize(), t: dT.normalize(), c: dC.normalize() };
    this.h0 = frame(new V3(1, 0, 0), new V3(0, -1, 0), new Q4()).invert(); this.t0 = frame(this.d.t, X, new Q4()).invert(); this.c0 = frame(this.d.c, X, new Q4()).invert();
    this.core = ['hips', 'spine', 'chest', 'neck', 'head'].map((n) => m[n]);
    this.side = ['L', 'R'].map((S) => ({ S, sg: S === 'L' ? 1 : -1, b: Object.fromEntries(['shoulder', 'upperArm', 'forearm', 'hand', 'thigh', 'calf', 'foot', 'toe'].map((n) => [n, m[`${S}_${n}`]])), fin: FINGERS.map((f) => [1, 2, 3].map((i) => m[`${S}_${f}${i}`])), knee: new V3(0, 0, 1) }));
  }
  /** P: Float64Array(SIZE) */
  apply(P) {
    const at = (k, out) => { const o = SLOTS[k][0]; return out.set(P[o], P[o + 1], P[o + 2]); }, eul = (k, out) => { const o = SLOTS[k][0]; return out.setFromEuler(_E.set(P[o], P[o + 1], P[o + 2], 'YXZ')); };
    const turn = q[0].setFromAxisAngle(Y, P[0]), hipQ = eul('hipR', q[1]), hipP = this.F ? at('hip', v[0]).multiplyScalar(this.F.legK).add(this.J.hips) : at('hip', v[0]).add(this.J.hips), [hips, spine, chest, neck, head] = this.core;
    hips.position.copy(hipP).applyQuaternion(turn); hips.quaternion.copy(turn).multiply(hipQ);
    eul('spine', spine.quaternion); eul('chest', chest.quaternion); eul('neck', neck.quaternion); eul('head', head.quaternion);
    this.frame = (this.frame || 0) + 1; for (const s of this.side) { s.last = s.twist; this._arm(P, s); this._leg(P, s, hipP, hipQ); }
  }
  _mir(s, src, dst) { return s.sg > 0 ? dst.copy(src) : dst.set(src.x, -src.y, -src.z, src.w); } // X 鏡射
  /** 鎖骨：手臂抬高或前伸時跟著帶（u 為上臂方向） */
  clav(lift, fwd, u, out) { const up = u.y, r = lift + 0.42 * Math.max(0, up + 0.15) ** 1.3 - 0.05 * Math.max(0, -up - 0.3), fw = fwd + 0.20 * u.z * (1 - Math.abs(u.y) * 0.5); return out.setFromEuler(_E.set(0, -fw, r, 'YZX')); }
  _arm(P, s) {
    const o = (k) => SLOTS[`${s.S}.${k}`][0], get = (k, out) => { const i = o(k); return out.set(P[i], P[i + 1], P[i + 2]); }, { d, l, J } = this;
    const u = get('u', v[1]).normalize(), f = get('f', v[2]).normalize(), ik = clamp(P[o('ik')], 0, 1), c = o('clav');
    const clavQ = this.clav(P[c], P[c + 1], u, q[2]);
    if (ik > 0.001) { // 兩骨 IK：先求肩關節，再解手肘
      const S0 = v[3].copy(J.L_upperArm).sub(J.L_shoulder).applyQuaternion(clavQ).add(J.L_shoulder), T = get('t', v[4]), e = get('e', v[5]); if (this.F && !this.raw) T.sub(v[6].copy(this.hu).applyQuaternion(clavQ).add(this.hs)).multiplyScalar(this.F.armK).add(S0);
      const D = v[6].copy(T).sub(S0), L = clamp(D.length(), Math.abs(l.u - l.f) + 0.01, (l.u + l.f) * 0.998); D.normalize(); const ca = (l.u * l.u + L * L - l.f * l.f) / (2 * l.u * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); e.addScaledVector(D, -e.dot(D)).normalize();
      const iu = v[7].copy(D).multiplyScalar(ca).addScaledVector(e, sa), jf = v[8].copy(D).multiplyScalar(L).addScaledVector(iu, -l.u).normalize(); u.lerp(iu, ik).normalize(); f.lerp(jf, ik).normalize();
    }
    const uQ = q[3].setFromUnitVectors(d.u, u), fQ = q[4].setFromUnitVectors(v[3].copy(d.f).applyQuaternion(uQ), f).multiply(uQ);
    const w = o('hq'), hQ = q[5].set(P[w], P[w + 1], P[w + 2], P[w + 3]).normalize(), hx = v[4].copy(X).applyQuaternion(hQ);
    hQ.premultiply(q[7].setFromUnitVectors(hx, v[5].copy(hx).add(get('h', v[6])).normalize())).multiply(this.h0);
    { const fx = v[4].copy(X).applyQuaternion(fQ), hd = v[5].copy(X).applyQuaternion(hQ), a = Math.acos(clamp(fx.dot(hd), -1, 1)); if (a > 0.75) { const b = 0.75 + 0.3 * (1 - Math.exp(-(a - 0.75) / 0.3)); hQ.premultiply(q[7].setFromAxisAngle(v[6].crossVectors(hd, fx).normalize(), a - b)); } } // 腕部彎折超過 43° 起漸漸擋住（上限 60°）
    // 翻掌的扭轉像真人一樣分攤：腕 ≤33°、前臂旋前旋後為主、大角度時連同上臂一起轉（掌心向上 = 負向，可達 -200°）
    const rel = q[6].copy(fQ).invert().multiply(hQ); let tw = 2 * Math.atan2(rel.x, rel.w); if (tw > 1.5) tw -= 2 * Math.PI; if (tw < 1.5 - 2 * Math.PI) tw += 2 * Math.PI;
    { const p = s.last, n = tw + (tw < p ? 2 : -2) * Math.PI; if (p !== undefined && Math.abs(n - p) < Math.abs(tw - p) && n > -5.4 && n < 2.2) tw = n; } s.twist = tw; // 接近極限時沿用上一幀的那一邊，前臂不會突然反轉一圈
    const ex = max(0, Math.abs(tw) - 0.8), up = Math.sign(tw) * 0.75 * (1 - Math.exp(-ex * 0.55 / 0.75)), wr = 0.57 * Math.tanh(0.32 * (tw - up) / 0.57);
    uQ.multiply(q[7].setFromAxisAngle(X, up)); fQ.multiply(q[7].setFromAxisAngle(X, tw - wr));
    const b = s.b, inv = q[8]; this._mir(s, clavQ, b.shoulder.quaternion); this._mir(s, inv.copy(clavQ).invert().multiply(uQ), b.upperArm.quaternion); this._mir(s, inv.copy(uQ).invert().multiply(fQ), b.forearm.quaternion); this._mir(s, inv.copy(fQ).invert().multiply(hQ), b.hand.quaternion);
    const F = o('fin'); s.fin.forEach((bones, i) => { if (!bones[0]) return; const a = P[F + i * 3], k = P[F + i * 3 + 1], sp = P[F + i * 3 + 2], g = s.sg;
      if (i) { bones[0].rotation.set(0, sp * g, -a * g); bones[1]?.rotation.set(0, 0, -k * g); bones[2]?.rotation.set(0, 0, -k * 0.72 * g); }
      else { bones[0].rotation.set(a, (0.30 * a + sp) * g, -0.20 * a * g); bones[1]?.rotation.set(0.25 * k, 0.75 * k * g, -0.25 * k * g); bones[2]?.rotation.set(0.25 * k, 0.85 * k * g, -0.2 * k * g); } });
  }
  /** 踝的位置：靜止位置＋位移。其他體格先換算腿長，再補腳掌支點的差 */
  _ankle(T, d, a) { return this.F ? T.add(this.F.footFix(a, d.multiplyScalar(this.F.legK))) : T.add(d); }
  _leg(P, s, hipP, hipQ) {
    const o = (k) => SLOTS[`${s.S}.${k}`][0], { d, l, J } = this, g = s.sg, get = (k, out) => { const i = o(k); return out.set(P[i] * g, P[i + 1], P[i + 2]); }, b = s.b, mx = (a, out) => out.set(a.x * g, a.y, a.z);
    const H = mx(J.L_thigh, v[1]).sub(J.hips).applyQuaternion(hipQ).add(hipP), T = this._ankle(mx(J.L_foot, v[3]), get('foot', v[2]), P[o('fr')]), D = v[4].copy(T).sub(H), L = max(this.legMin, reach(D.length(), (l.t + l.c) * 0.9992, this.soft)); D.normalize();
    const K = get('knee', v[5]); K.addScaledVector(D, -K.dot(D)).normalize(); const ca = (l.t * l.t + L * L - l.c * l.c) / (2 * l.t * L), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), th = v[6].copy(D).multiplyScalar(ca).addScaledVector(K, sa), cf = v[7].copy(D).multiplyScalar(L).addScaledVector(th, -l.t).normalize();
    // 以膝鉸鏈軸(大腿、小腿共用，恆與兩者垂直)定向；基底以左腿為準，右腿鏡射
    const fr = o('fr'), N = v[10].crossVectors(K, D), M = (a, c0, out) => { const w = v[8].copy(a), k = v[9].copy(N); w.x *= g; k.y *= g; k.z *= g; frame(w, k, out).multiply(c0); return this._mir(s, out, out); };
    const tQ = M(th, this.t0, q[2]), cQ = M(cf, this.c0, q[3]), fQ = q[4].setFromEuler(_E.set(P[fr], P[fr + 1] * g, P[fr + 2] * g, 'YXZ')), iv = q[5];
    b.thigh.quaternion.copy(iv.copy(hipQ).invert().multiply(tQ)); b.calf.quaternion.copy(iv.copy(tQ).invert().multiply(cQ)); b.foot.quaternion.copy(iv.copy(cQ).invert().multiply(fQ)); b.toe.rotation.set(P[o('toe')], 0, 0);
  }
}
/** 繞前掌（pitch>0 踮起）或鞋跟（pitch<0 勾腳）轉動時，踝關節的位移 [dy, dz] */
export function footPivot(a) {
  const y = 0.105, z = a >= 0 ? -0.034 - 0.052 : -0.034 + 0.062, c = Math.cos(a), s = Math.sin(a); return [y * c - z * s - y, y * s + z * c - z];
}
