// 身型表：同一副底子變出不同體格。look.build = 'f_tall'，建立角色時決定；不寫＝勻稱。代號一經發布不再改名。
//   s 全身等比（頭不縮）、leg 腿加長（公尺）、sh 肩、ch 胸廓、wa 腰、hp 胯 的寬度倍率，dp 軀幹厚、lm 四肢粗、arm 臂長、nk 頸粗、head 頭、stoop 背彎（弧度，長者）
export const BUILDS = {
  f_even: { name: '勻稱', who: ['f'] },
  f_tall: { name: '修長', who: ['f'], s: 1.02, leg: 0.050, sh: 0.94, ch: 0.93, wa: 0.92, hp: 0.935, dp: 0.92, lm: 0.90, arm: 1.03, nk: 0.92, head: 0.955 },
  f_heroic: { name: '英挺', who: ['f'], s: 1.015, leg: 0.006, sh: 1.17, ch: 1.11, wa: 1.06, hp: 0.97, dp: 1.06, lm: 1.14, arm: 1.02, nk: 1.10, head: 1.0 },
  f_petite: { name: '嬌小', who: ['f'], s: 0.935, leg: -0.012, sh: 0.965, ch: 0.98, wa: 0.985, hp: 0.98, dp: 0.98, lm: 0.98, nk: 0.98, head: 0.985 },
  f_soft: { name: '圓潤', who: ['f'], s: 0.985, leg: -0.010, sh: 1.05, ch: 1.11, wa: 1.19, hp: 1.13, dp: 1.13, lm: 1.18, nk: 1.07, head: 1.015 },
  m_even: { name: '勻稱', who: ['m'] },
  m_tall: { name: '修長', who: ['m'], s: 1.02, leg: 0.030, sh: 0.975, ch: 0.955, wa: 0.945, hp: 0.965, dp: 0.95, lm: 0.94, arm: 1.02, nk: 0.96, head: 0.98 },
  m_lean: { name: '精悍', who: ['m'], s: 0.965, leg: -0.006, sh: 1.045, ch: 1.02, wa: 0.94, hp: 0.97, dp: 0.97, lm: 1.04, nk: 1.03, head: 0.995 },
  m_mighty: { name: '魁梧', who: ['m'], s: 1.045, leg: 0.004, sh: 1.155, ch: 1.155, wa: 1.10, hp: 1.06, dp: 1.13, lm: 1.17, arm: 1.01, nk: 1.15, head: 0.99 },
  m_broad: { name: '寬厚', who: ['m'], s: 0.98, leg: -0.014, sh: 1.075, ch: 1.13, wa: 1.27, hp: 1.13, dp: 1.22, lm: 1.13, nk: 1.12, head: 1.02 },
  e_gaunt: { name: '清癯', who: ['e'], s: 1.02, leg: 0.010, sh: 0.95, ch: 0.92, wa: 0.88, hp: 0.93, dp: 0.90, lm: 0.90, nk: 0.92, head: 0.985, stoop: -0.05 },
  e_even: { name: '勻稱', who: ['e'] },
  e_stoop: { name: '佝僂', who: ['e'], s: 0.965, leg: -0.012, sh: 0.96, ch: 0.98, wa: 1.02, dp: 1.05, lm: 0.95, nk: 0.98, head: 1.01, stoop: 0.17 },
  e_broad: { name: '寬厚', who: ['e'], s: 0.985, sh: 1.09, ch: 1.12, wa: 1.24, hp: 1.12, dp: 1.18, lm: 1.12, nk: 1.12, head: 1.02, stoop: -0.03 },
};
const lerp = (a, b, t) => a + (b - a) * t;
/** 體型表 F 依倍率 b 改成另一份（純資料，不動原表） */
export function applyBuild(F, b) {
  const { s = 1, leg = 0, sh = 1, ch = 1, wa = 1, hp = 1, dp = 1, lm = 1, arm = 1, nk = 1, head = 1, stoop = 0 } = b, J = F.joints, y0 = J.L_foot[1], y1 = J.L_thigh[1], S = J.L_upperArm, up = (y) => leg * Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), Y = (y) => (y + up(y)) * s;
  const K = [[J.hips[1] - 0.02, hp], [J.spine[1] + 0.05, wa], [J.chest[1] + 0.07, ch], [S[1], sh]], kx = (y) => { if (y <= K[0][0]) return hp; for (let i = 1; i < 4; i++) if (y <= K[i][0]) { const t = (y - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], t * t * (3 - 2 * t)); } return y > J.neck[1] - 0.03 ? lerp(sh, nk, Math.min(1, (y - J.neck[1] + 0.03) / 0.03)) : sh; };
  const X = (x) => (x < S[0] ? x * sh : S[0] * sh + (x - S[0]) * arm) * s, side = (p) => [X(p[0]), Y(p[1]), p[2] * s], P = (p) => [p[0] * kx(p[1]) * s, Y(p[1]), p[2] * s], HJ = J.head, dy = Y(HJ[1]) - HJ[1], dz = HJ[2] * (s - 1), hd = (p) => [p[0], p[1] + dy, p[2] + dz], H = F.head;
  return { ...F, H: +(F.H + dy).toFixed(3), headK: (F.headK || 1) * head, ...((F.stoop || stoop) && { stoop: (F.stoop || 0) + stoop }), foot: Object.fromEntries(Object.entries(F.foot).map(([k, v]) => [k, v * s])), hand: { ...F.hand, k: F.hand.k * s, rad: Object.fromEntries(Object.entries(F.hand.rad).map(([k, r]) => [k, r.map((v) => v * s)])), tip: Object.fromEntries(Object.entries(F.hand.tip).map(([k, v]) => [k, v * s])) },
    joints: Object.fromEntries(Object.entries(J).map(([k, p]) => [k, /houlder|Arm|arm|_hand/.test(k) ? side(p) : k === 'head' || k === 'headTop' ? hd(p) : /thigh|calf|foot|toe/.test(k) ? [p[0] * hp * s, Y(p[1]), p[2] * s] : [p[0], Y(p[1]), p[2] * s]])),
    torso: F.torso.map(([y, w, a, c]) => [Y(y), w * kx(y) * s, a * dp * s, c * dp * s]), leg: F.leg.map(([y, x, z, a, c]) => [Y(y), x * hp * s, z * s, a * lm * s, c * lm * s]), arm: F.arm.map(([x, y, z, a, c]) => [X(x), Y(y), z * s, a * lm * s, c * lm * s]),
    neck: { ...F.neck, y: [Y(F.neck.y[0]), F.neck.y[1] + dy], z: F.neck.z.map((z) => z * s), rx: F.neck.rx * nk * s, rz: F.neck.rz * nk * s }, trap: F.trap && { ...F.trap, a: side(F.trap.a), b: side(F.trap.b) }, pec: F.pec && { ...F.pec, c: P(F.pec.c), r: F.pec.r.map((r) => r * s) },
    head: { ...H, c: hd(H.c), chin: hd(H.chin), noseTip: hd(H.noseTip), mouth: hd(H.mouth), eyeY: H.eyeY + dy, browY: H.browY + dy, hairlineY: H.hairlineY + dy, earY: H.earY + dy } };
}
