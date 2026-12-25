// 握持：手掌貼柄、手指照柄的斷面一節一節彎到碰到為止、拇指扣住、副手以 IK 跟著柄走。
// 全部在角色根座標（未含身高縮放）計算；左右手共用左手座標（指尖 +X、掌心 -Y、拇指 +Z），右手鏡射。
import * as GX from '../gl/index.js';
import { SLOTS, SIZE, FINGERS } from './ik.js';
const V3 = GX.Vector3, Q4 = GX.Quaternion, clamp = GX.MathUtils.clamp, PI = Math.PI;

/** 剛體姿態 {p,q} 的合成：out = a ∘ b */
export const pose = () => ({ p: new V3(), q: new Q4() });
export const mul = (a, b, out) => { const x = _m1.copy(b.p).applyQuaternion(a.q).add(a.p), y = _q1.copy(a.q).multiply(b.q); out.p.copy(x); out.q.copy(y); return out; };
export const inv = (a, out) => { _q1.copy(a.q).invert(); _m1.copy(a.p).negate().applyQuaternion(_q1); out.q.copy(_q1); out.p.copy(_m1); return out; };
const _m1 = new V3(), _q1 = new Q4();

const RAD = { thumb: [9.2, 6.2, 5.0, 2.8], index: [6.0, 4.7, 4.0, 2.4], middle: [6.1, 4.8, 4.1, 2.5], ring: [5.9, 4.6, 3.9, 2.4], pinky: [5.2, 4.0, 3.4, 2.1] }, TIP = { thumb: 0.0187, index: 0.0156, middle: 0.0179, ring: 0.0166, pinky: 0.0134 }; // 指骨半徑（公釐）、末節長
/** 掌心貼柄處（靜止座標）：柄越粗越往掌根靠 */
const PALM_Y = 1.3112, palmX = (r) => 0.5535 - 0.50 * r, PALM_Z = -0.0145;
const THUMB_AXIS = new V3(0.75, 0.25, -0.61).normalize(), THUMB_BACK = new V3(0.25, 0.75, 0.62).normalize(); // 拇指屈曲軸、指甲朝向

export class Grasp {
  constructor(rig) { this.rig = rig; this.dim = rig.form ? rig.form.palm : { RAD, TIP, y: PALM_Y, x: palmX, z: PALM_Z }; this.P = new Float64Array(SIZE); this.side = { L: this._side('L', 1), R: this._side('R', -1) }; this.refresh(); }
  _side(S, g) { const m = this.rig.map; return { S, g, arm: ['shoulder', 'upperArm', 'forearm', 'hand'].map((n) => m[`${S}_${n}`]), fin: FINGERS.map((n) => [1, 2, 3].map((i) => m[`${S}_${n}${i}`])), hand: pose(), elbow: new V3(), J: [], rf: [], palm: new V3(), keep: Array.from({ length: 4 }, () => new Q4()), out: Array.from({ length: 15 }, () => new Q4()), key: '', w: 0 }; }
  /** 體型改變後重讀手的尺寸 */
  refresh() {
    const { rig, dim: D } = this, J = rig.rest, t = [0, 0, 0], u = [0, 0, 0], A = rig.warp?.arm || ((x, y, z, o) => { o[0] = x; o[1] = y; o[2] = z; });
    A(0.55, 1.32, -0.018, t); A(0.55, 1.33, -0.018, u); this.fat = (u[1] - t[1]) / 0.01;
    for (const s of Object.values(this.side)) {
      const w = J[`${s.S}_hand`]; s.key = '';
      s.J = FINGERS.map((n) => { const a = [1, 2, 3].map((i) => { const p = J[`${s.S}_${n}${i}`]; return new V3((p.x - w.x) * s.g, p.y - w.y, p.z - w.z); }); a.push(a[2].clone().sub(a[1]).setLength(D.TIP[n]).add(a[2])); return a; });
      s.rf = FINGERS.map((n) => D.RAD[n].map((r) => r * 0.001 * this.fat)); s.palmAt = (r) => { A(D.x(r / this.fat), D.y, D.z, t); return s.palm.set(t[0] - Math.abs(w.x), t[1] - w.y, t[2] - w.z); };
    }
  }
  /** 根座標中的骨骼姿態（只沿該手臂往上走，不必更新整副骨架） */
  fk() {
    const m = this.rig.map, step = (b, a, o) => { o.p.copy(b.position).applyQuaternion(a.q).add(a.p); o.q.copy(a.q).multiply(b.quaternion); return o; };
    const h = this.hips ||= pose(), sp = this.spine ||= pose(), c = this.chest ||= pose(); h.p.copy(m.hips.position); h.q.copy(m.hips.quaternion); step(m.spine, h, sp); step(m.chest, sp, c); for (const s of Object.values(this.side)) this.fkArm(s);
  }
  fkArm(s) { const c = this.chest, t = s.tmp ||= pose(); let a = c; s.arm.forEach((b, i) => { t.p.copy(b.position).applyQuaternion(a.q).add(a.p); t.q.copy(a.q).multiply(b.quaternion); s.hand.p.copy(t.p); s.hand.q.copy(t.q); a = s.hand; if (i === 1) s.shoulder = (s.shoulder || new V3()).copy(t.p); if (i === 2) s.elbow.copy(t.p); }); }
  /** 手的局部座標中：柄軸（朝虎口）、指向（刃口側）；tilt 為柄斜過掌心的角度 */
  axes(s, tilt, a, e) { const c = Math.cos(tilt), n = Math.sin(tilt); a.set(n * s.g, 0, c); e.set(c * s.g, 0, -n); }
  /** 手 → 兵器。wy 為握點，回傳兵器原點姿態（根座標） */
  weaponAt(s, G, wy, tilt, S, out) {
    const a = _a, e = _b, c = G.c(wy), q = _q; this.axes(s, tilt, a, e); basis(e, a, q); // 兵器 -X（刃）朝指尖、+Y 朝虎口
    const r = this.palmR(s, G, wy, q) * S, C = _c.copy(s.palmAt(r)); C.x *= s.g; C.y -= r - 0.0008; // 掌肉略受壓
    out.q.copy(s.hand.q).multiply(q); out.p.copy(C).applyQuaternion(s.hand.q).add(s.hand.p).sub(_d.set(c[0], wy, c[1]).multiplyScalar(S).applyQuaternion(out.q)); return out;
  }
  /** 掌心那一側的柄半徑：由手的 +Y 換到兵器斷面角度 */
  palmR(s, G, wy, q) { const n = _d.set(0, 1, 0).applyQuaternion(_q2.copy(q).invert()); return G.rad(wy, Math.atan2(n.z, n.x)); }
  /** 兵器 → 手：w 為兵器姿態、e 為指向（根座標，會自動與柄軸垂直） */
  handAt(s, w, G, wy, e, tilt, S, out) {
    const ax = _a.set(0, 1, 0).applyQuaternion(w.q), ed = _e.copy(e).addScaledVector(ax, -e.dot(ax)).normalize(), la = _b, le = _f; this.axes(s, tilt, la, le);
    basis(le, la, _q); basis(ed, ax, _q2); out.q.copy(_q2).multiply(_q3.copy(_q).invert()); return this.seat(s, w, G, wy, S, out); // 手的朝向
  }
  /** 手的朝向 out.q 已定，求手腕位置讓掌心貼柄 */
  seat(s, w, G, wy, S, out) {
    const n = _d.set(0, 1, 0).applyQuaternion(out.q).applyQuaternion(_q3.copy(w.q).invert()), r = G.rad(wy, Math.atan2(n.z, n.x)) * S, C = _c.copy(s.palmAt(r)); C.x *= s.g; C.y -= r - 0.0008; const c = G.c(wy);
    out.p.set(c[0], wy, c[1]).multiplyScalar(S).applyQuaternion(w.q).add(w.p).sub(C.applyQuaternion(out.q)); return out;
  }
  /** 把手腕放到指定姿態（根座標），pole 為手肘朝向（該側向外為 +X 的胸腔座標），w 權重 */
  reach(solver, s, h, pole, w) {
    if (w <= 0) return; const { P, chest } = this, o = (k) => SLOTS[`${s.S}.${k}`][0], S = solver.side[s.g > 0 ? 0 : 1], ci = _q3.copy(chest.q).invert();
    const t = _c.copy(h.p).sub(chest.p).applyQuaternion(ci).add(this.rig.rest.chest), q = _q2.copy(ci).multiply(h.q); if (s.g < 0) { t.x = -t.x; q.y = -q.y; q.z = -q.z; }
    q.multiply(_q3.copy(solver.h0).invert()); P[o('ik')] = 1; P.set([t.x, t.y, t.z], o('t')); P.set([pole.x, pole.y, pole.z], o('e')); P.set([q.x, q.y, q.z, q.w], o('hq')); P.fill(0, o('h'), o('h') + 3); { const d = _d.copy(t).sub(solver.J.L_upperArm).normalize(); P.set([d.x, d.y, d.z], o('u')); P.set([d.x, d.y, d.z], o('f')); }
    s.arm.forEach((b, i) => s.keep[i].copy(b.quaternion)); const { last, twist } = S; S.last = S.ikFrame >= solver.frame - 1 ? S.ikTwist : twist; S.ikFrame = solver.frame; solver.raw = true; /* 目標已經是這個體格的實際尺寸，不再換算 */ solver._arm(P, S); solver.raw = false; S.ikTwist = S.twist; S.last = last; S.twist = twist; /* 前臂往哪邊轉，動作與 IK 各記各的，否則兩邊互相拉扯會整圈翻過去 */ if (w < 1) s.arm.forEach((b, i) => b.quaternion.copy(s.keep[i].slerp(b.quaternion, w))); this.fkArm(s);
  }
  /** 手腕最多能離肩多遠 */
  get armLen() { const J = this.rig.rest; return J.L_upperArm.distanceTo(J.L_forearm) + J.L_forearm.distanceTo(J.L_hand); }

  /** 依柄形算出 15 節指骨的旋轉（存在 s.out），w 為兵器姿態 */
  fingers(s, w, G, S) {
    const M = this.rel ||= pose(); inv(w, _p1); mul(_p1, s.hand, M); // 手 → 兵器座標
    const key = [M.p.x, M.p.y, M.p.z, M.q.x, M.q.y, M.q.z].map((v) => v.toFixed(3)).join(); if (key === s.key) return; s.key = key;
    const g = s.g, k = 1 / S, dist = (v) => { const u = _h.set(v.x * g, v.y, v.z).applyQuaternion(M.q).add(M.p); return G.dist(u.x * k, u.y * k, u.z * k) * S; };
    const Q = [_t0, _t1, _t2]; this.pads ||= {}; const pad = this.pads[s.S] = []; let gap = 0;
    for (let i = 1; i < 5; i++) {
      const J = s.J[i], R = s.rf[i], at = [J[0].clone(), new V3(), new V3(), new V3()], base = _q.identity(); let kSum = 0;
      for (let n = 0; n < 3; n++) {
        const seg = _s.copy(J[n + 1]).sub(J[n]), sp = n ? 0 : SPREAD[i], max = [1.62, 1.85, 1.25][n], min = n ? 0 : -0.25;
        const try_ = (a) => { Q[n].setFromEuler(_E.set(0, sp, -a)); const q = _q2.copy(base).multiply(Q[n]); let d = 9; for (const f of n ? [0.3, 0.65, 1] : [0.45, 0.75, 1]) { const p = _v.copy(seg).multiplyScalar(f).applyQuaternion(q).add(at[n]); d = Math.min(d, dist(p) - (R[n] + (R[n + 1] - R[n]) * f)); } return d; };
        let a = min, b = max; const STEP = 0.09; while (a < max && try_(a + STEP) > 0) a += STEP; if (a >= max) a = max; else { b = a + STEP; for (let j = 0; j < 7; j++) { const m = (a + b) / 2; try_(m) > 0 ? a = m : b = m; } }
        if (n === 2 && a >= max) a = Math.min(max, kSum * 0.45); kSum += a; gap = Math.max(gap, try_(a)); try_(a); base.multiply(Q[n]); at[n + 1].copy(seg).applyQuaternion(base).add(at[n]); mir(Q[n], g, s.out[i * 3 + n]);
      }
      pad.push(at);
    }
    this._thumb(s, dist, pad); return gap;
  }
  /** 拇指：從虎口繞到柄的另一側扣住，不碰到食指與中指。以小規模搜尋求角度 */
  _thumb(s, dist, pad) {
    const J = s.J[0], R = s.rf[0], x0 = s.thumb || [0.35, 0.1, -0.35, 0.35, 0.3], seg = [0, 1, 2].map((i) => J[i + 1].clone().sub(J[i])), q = _q, p = new V3(), pts = [];
    const run = (x) => { q.setFromAxisAngle(_v.set(x[0], x[1], x[2]).normalize(), Math.hypot(x[0], x[1], x[2]) || 1e-6); p.copy(J[0]); pts.length = 0; for (let i = 0; i < 3; i++) { if (i) q.multiply(_q2.setFromAxisAngle(THUMB_AXIS, x[2 + i])); for (const f of i ? [0.35, 0.7, 1] : [0.7, 1]) pts.push([_v.copy(seg[i]).multiplyScalar(f).applyQuaternion(q).add(p).clone(), R[i] + (R[i + 1] - R[i]) * f]); p.add(_v.copy(seg[i]).applyQuaternion(q)); } };
    const cost = (x) => {
      run(x); let E = 7 * (x[0] * x[0] + x[1] * x[1] + x[2] * x[2]) + 2.0 * ((x[3] - 0.35) ** 2 + (x[4] - 0.35) ** 2); for (const [k, lo, hi] of [[3, -0.1, 1.1], [4, -0.1, 1.2]]) { const o = Math.max(lo - x[k], x[k] - hi, 0); E += 400 * o * o; }
      pts.forEach(([v, r], i) => { const d = (dist(v) - r) * 1000; E += d < 0 ? d * d * 5 : i === 7 ? d * d * 0.30 : i > 3 ? d * d * 0.05 : 0; for (const [n, L] of [[1, pad[0]], [2, pad[1]]]) for (let k = 0; k < 3; k++) { const gap = (segDist(v, L[k], L[k + 1]) - r - s.rf[n][k + 1]) * 1000; if (gap < 0) E += gap * gap * 1.2; } });
      const back = _w.copy(THUMB_BACK).applyQuaternion(q), tip = pts[7][0], e = 1e-3; const d0 = dist(tip), n = _g.set(dist(_v.set(tip.x + e, tip.y, tip.z)) - d0, dist(_v.set(tip.x, tip.y + e, tip.z)) - d0, dist(_v.set(tip.x, tip.y, tip.z + e)) - d0).normalize(); return E + 9 * (1 - back.dot(n)) + 5 * (1 + n.y); // 指腹朝柄；盡量扣到掌心的對側
    };
    const x = s.thumb = simplex(cost, x0, 0.25, s.thumb ? 60 : 260); q.setFromAxisAngle(_v.set(x[0], x[1], x[2]).normalize(), Math.hypot(x[0], x[1], x[2]) || 1e-6); mir(q, s.g, s.out[0]); for (const i of [1, 2]) mir(q.setFromAxisAngle(THUMB_AXIS, x[2 + i]), s.g, s.out[i]); run(x); s.thumbPts = pts;
  }
  /** 把算好的手指寫進骨骼，w 為握緊程度 */
  close(s, w) { if (w <= 0) return; s.fin.forEach((bs, i) => bs.forEach((b, n) => { b?.quaternion.slerp(s.out[i * 3 + n], w); })); }
}
const SPREAD = [0, 0.02, 0, -0.03, -0.10];
const mir = (q, g, out) => (g > 0 ? out.copy(q) : out.set(q.x, -q.y, -q.z, q.w));
/** 旋轉：兵器 -X → e、+Y → a */
function basis(e, a, out) { _x.copy(e).negate(); _z.crossVectors(_x, a); return out.setFromRotationMatrix(_M.makeBasis(_x, a, _z)); }
function segDist(p, a, b) { const ab = _x.copy(b).sub(a), t = clamp(_z.copy(p).sub(a).dot(ab) / ab.lengthSq(), 0, 1); return _z.copy(a).addScaledVector(ab, t).distanceTo(p); }
/** Nelder–Mead 單純形搜尋：參數少、不需導數 */
function simplex(f, x0, h, it) {
  const n = x0.length, X = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + h : v)))].map((x) => [f(x), x]);
  for (let k = 0; k < it; k++) {
    X.sort((a, b) => a[0] - b[0]); const c = x0.map((_, j) => X.slice(0, n).reduce((s, q) => s + q[1][j], 0) / n), w = X[n], at = (t) => { const x = c.map((v, j) => v + t * (w[1][j] - v)); return [f(x), x]; }; let r = at(-1);
    if (r[0] < X[0][0]) { const e = at(-2); if (e[0] < r[0]) r = e; } else if (r[0] >= X[n - 1][0]) { const q = at(r[0] < w[0] ? -0.5 : 0.5); if (q[0] < Math.min(r[0], w[0])) r = q; else { for (let i = 1; i <= n; i++) { const x = X[i][1].map((v, j) => (v + X[0][1][j]) / 2); X[i] = [f(x), x]; } continue; } } X[n] = r;
  }
  return X.sort((a, b) => a[0] - b[0])[0][1];
}
const [_a, _b, _c, _d, _e, _f, _g, _h, _s, _u, _v, _w, _x, _z] = Array.from({ length: 14 }, () => new V3()), [_q, _q2, _q3, _t0, _t1, _t2] = Array.from({ length: 6 }, () => new Q4()), _M = new GX.Matrix4(), _E = new GX.Euler(), _p1 = pose();
