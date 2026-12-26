// 體格（form）：把一組體型表變成與 core/anatomy.js 同名的函式組，再加上碰撞體、動作換算、手、滑桿形變。
// 漣月沒有 form（rig.form 為 null），她走原本的 anatomy.js 與 custom/shape.js，一步都不多算。
// 用法與新增體格的步驟見 docs/modules/figures-form.md
import { JOINTS as HER, torsoAt as herTorso } from './anatomy.js';
import { faceWarp, bodyWarp } from '../custom/form_shape.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** 平滑查表（Catmull-Rom，非均勻）：與 anatomy.js 的 table() 相同 */
function table(rows) {
  const n = rows.length, m = rows[0].length;
  return (k) => {
    if (k <= rows[0][0]) return rows[0].slice(1); if (k >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (rows[i + 1][0] < k) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)], h = c[0] - b[0], t = (k - b[0]) / h, t2 = t * t, t3 = t2 * t, out = [];
    for (let j = 1; j < m; j++) { const m0 = (c[j] - a[j]) / (c[0] - a[0] || 1) * h, m1 = (d[j] - b[j]) / (d[0] - b[0] || 1) * h; out.push((2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m1); }
    return out;
  };
}
const ell = (x, y, a, b) => { const k = Math.hypot(x / a, y / b); return (k - 1) * Math.min(a, b); };
const ellipsoid = (p, c, r) => (Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 1) * Math.min(r[0], r[1], r[2]);
const capsule = (p, a, b, r) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = p[0] - a[0], v = p[1] - a[1], w = p[2] - a[2], t = clamp((u * x + v * y + w * z) / (x * x + y * y + z * z)); return Math.hypot(u - x * t, v - y * t, w - z * t) - r; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** 由體型表產生與 anatomy.js 同名的一組函式。所有預設距離場都是這個體格自己的 bodySDF */
export function createAnatomy(T) {
  const JOINTS = T.joints, HEAD = T.head, torsoAt = table(T.torso), legAt = table(T.leg), armAt = table(T.arm), N = T.neck, K = T.blend || 1;
  const [ty0, ty1] = [T.torso[0][0], T.torso.at(-1)[0]], [ly0, ly1] = [T.leg[0][0], T.leg.at(-1)[0]], [ax0, ax1] = [T.arm[0][0], T.arm.at(-1)[0]];
  function torsoSDF(p) {
    const y = clamp(p[1], ty0, ty1), [w, zf, zb] = torsoAt(y); let d = ell(p[0], p[2] - (zf + zb) / 2, w, (zf - zb) / 2); if (p[1] !== y) d = Math.hypot(Math.max(d, 0), p[1] - y);
    const q = [Math.abs(p[0]), p[1], p[2]]; if (T.trap) d = smin(d, capsule(q, T.trap.a, T.trap.b, T.trap.r), T.trap.k); if (T.pec) d = smin(d, ellipsoid(q, T.pec.c, T.pec.r), T.pec.k); return d;
  }
  function neckSDF(p) { const y = clamp(p[1], ...N.y), t = (y - N.y[0]) / (N.y[1] - N.y[0]), d = ell(p[0], p[2] - lerp(...N.z, t), N.rx, N.rz); return p[1] === y ? d : Math.hypot(Math.max(d, 0), p[1] - y); }
  function armSDF(p) { const ax = Math.abs(p[0]), x = clamp(ax, ax0, ax1), [cy, cz, ry, rz] = armAt(x); let d = ell(p[1] - cy, p[2] - cz, ry, rz); if (ax !== x) d = Math.hypot(Math.max(d, 0), ax - x); return d; }
  function legSDF(p) { const ax = Math.abs(p[0]), y = clamp(p[1], ly0, ly1), [cx, cz, rx, rz] = legAt(y); let d = ell(ax - cx, p[2] - cz, rx, rz); if (p[1] !== y) d = Math.hypot(Math.max(d, 0), p[1] - y); return d; }
  /** 頭部近似：頭髮、帽冠貼合用。正式臉型由 parts/head_kit.js 決定，須落在此形體內外 3 mm */
  function headSDF(p) { const H = HEAD, m = (H.c[1] + H.chin[1]) / 2; let d = ellipsoid(p, H.c, H.r); d = smin(d, ellipsoid(p, [0, m, H.chin[2] - 0.046], [H.earX * 0.90, 0.068, 0.070]), 0.03); return smin(d, ellipsoid(p, [0, H.chin[1] + 0.019, H.chin[2] - 0.016], [0.029, 0.021, 0.024]), 0.045); }
  const bodySDF = (p) => { let d = smin(torsoSDF(p), armSDF(p), 0.040 * K); d = smin(d, neckSDF(p), 0.034 * K); return smin(d, legSDF(p), 0.030 * K); };
  const grad = (f, p, e = 6e-4) => { const g = [0, 1, 2].map((i) => { const a = p.slice(), b = p.slice(); a[i] += e; b[i] -= e; return (f(a) - f(b)) / (2 * e); }), l = Math.hypot(...g) || 1; return { n: g.map((v) => v / l), l }; };
  const project = (p, offset = 0, f = bodySDF, it = 8) => { p = p.slice(); for (let i = 0; i < it; i++) { const g = grad(f, p), d = clamp((f(p) - offset) / Math.max(g.l, 0.35), -0.03, 0.03); p = p.map((v, k) => v - g.n[k] * d); if (Math.abs(d) < 1e-5) break; } return { p, n: grad(f, p).n }; };
  const hit = (o, d, offset = 0, f = bodySDF, max = 1) => { let t = 0; for (let i = 0; i < 220 && t < max; i++) { const p = o.map((v, k) => v + d[k] * t), s = f(p) - offset; if (s < 2e-5) return project(p, offset, f, 3); t += Math.max(s * 0.55, 2e-4); } return null; };
  const hitFront = (x, y, offset = 0, f = bodySDF) => hit([x, y, 0.40], [0, 0, -1], offset, f, 0.8), hitBack = (x, y, offset = 0, f = bodySDF) => hit([x, y, -0.40], [0, 0, 1], offset, f, 0.8);
  const around = (y, theta, offset = 0, f = bodySDF, cx = 0, cz = null) => { if (cz === null) { const [, a, b] = torsoAt(clamp(y, ty0, ty1)); cz = (a + b) / 2; } const d = [-Math.sin(theta), 0, -Math.cos(theta)]; return hit([cx - d[0] * 0.42, y, cz - d[2] * 0.42], d, offset, f, 0.42) || project([cx - d[0] * 0.03, y, cz - d[2] * 0.03], offset, f, 12); }; // 極細處（頸根）軸心可能落在體外：改取最近的表面點

  /* 蒙皮權重：公式同 anatomy.bodyWeights，分界高度由關節推得（q＝軀幹長相對漣月） */
  const J = JOINTS, S = J.L_upperArm, E = J.L_forearm, W = J.L_hand, TH = J.L_thigh, KN = J.L_calf, AN = J.L_foot, TO = J.L_toe, q = (S[1] - J.hips[1]) / 0.398;
  function bodyWeights(p) {
    const [x, y, z] = p, ax = Math.abs(x), sd = x >= 0 ? 'L_' : 'R_', out = {}, add = (b, w) => { if (w > 1e-4) out[b] = (out[b] || 0) + w; };
    const kArm = smooth(S[1] - 0.098 * q, S[1] - 0.038 * q, y) * smooth(S[0] - 0.050 * q, S[0] + 0.045 * q, ax + (y - S[1]) * 0.10);
    if (kArm > 0) { const e = smooth(E[0] - 0.025 * q, E[0] + 0.025 * q, ax), h = smooth(W[0] - 0.013 * q, W[0] + 0.013 * q, ax); add(sd + 'upperArm', kArm * (1 - e)); add(sd + 'forearm', kArm * e * (1 - h)); add(sd + 'hand', kArm * e * h); }
    const rest = 1 - kArm, kLeg = smooth(TH[1] + 0.05 * q, TH[1] - 0.06 * q, y);
    if (kLeg > 0) { const l = smooth(-0.018 * q, 0.018 * q, x), kn = smooth(KN[1] + 0.045 * q, KN[1] - 0.045 * q, y), an = smooth(AN[1] + 0.03 * q, AN[1] - 0.02 * q, y), to = smooth(TO[2] - 0.015 * q, TO[2] + 0.012 * q, z) * smooth(AN[1] - 0.005 * q, AN[1] - 0.045 * q, y);
      for (const [s, w] of [['L_', l], ['R_', 1 - l]]) { const k = rest * kLeg * w; add(s + 'thigh', k * (1 - kn)); add(s + 'calf', k * kn * (1 - an)); add(s + 'foot', k * kn * an * (1 - to)); add(s + 'toe', k * kn * an * to); } }
    const r2 = rest * (1 - kLeg), a = smooth(J.spine[1] - 0.07 * q, J.spine[1] + 0.04 * q, y), b = smooth(J.chest[1] - 0.06 * q, J.chest[1] + 0.05 * q, y), n = smooth(J.neck[1] - 0.010 * q, J.neck[1] + 0.030 * q, y) * smooth(N.rx * 2.4, N.rx * 1.43, ax), hd = smooth(J.head[1] - 0.020 * q, J.head[1] + 0.016 * q, y);
    const cl = b * smooth(0.36 * S[0], 0.80 * S[0], ax) * smooth(S[1] - 0.048 * q, S[1] + 0.022 * q, y) * (1 - n) * 0.75;
    add('hips', r2 * (1 - a)); add('spine', r2 * a * (1 - b)); add('chest', r2 * a * b * (1 - n) * (1 - cl)); add(sd + 'shoulder', r2 * a * b * (1 - n) * cl); add('neck', r2 * a * b * n * (1 - hd)); add('head', r2 * a * b * n * hd);
    const arr = Object.entries(out).sort((u, v) => v[1] - u[1]).slice(0, 4), s = arr.reduce((v, e) => v + e[1], 0) || 1; return arr.map(([k, w]) => [k, w / s]);
  }
  return { smooth, torsoAt, legAt, armAt, JOINTS, HEAD, torsoSDF, neckSDF, armSDF, legSDF, headSDF, bodySDF, grad, project, hit, hitFront, hitBack, around, bodyWeights };
}

/** 腳踝繞前掌（a≥0 踮起）或鞋跟（a<0 勾腳）轉 a 弧度時的位移 [dy, dz]（公尺） */
const pivotOf = (y, z0, ball, heel) => (a) => { const z = a >= 0 ? z0 - ball : z0 - heel, c = Math.cos(a), s = Math.sin(a); return [y * c - z * s - y, y * s + z * c - z]; };
const HER_PIVOT = pivotOf(0.105, -0.034, 0.052, -0.062);

export function createForm(def) {
  const anat = createAnatomy(def), J = def.joints, H = def.head, F = def.foot, A = def.hand, pivot = pivotOf(F.ankleY, F.ankleZ, F.ballZ, F.heelZ);
  const legK = (J.L_thigh[1] - J.L_foot[1]) / 0.770, armK = (dist(J.L_upperArm, J.L_forearm) + dist(J.L_forearm, J.L_hand)) / (dist(HER.L_upperArm, HER.L_forearm) + dist(HER.L_forearm, HER.L_hand));
  const face = def.face(), mir = (a) => [-a[0], a[1], a[2]], w = J.L_hand;
  const form = {
    id: def.id, person: def.person, name: def.name, stage: def.stage, sex: def.sex, H: def.H, joints: J, anat, legK, armK, foot: F, handK: A.k, hand: A, headUp: (H.c[1] - J.head[1]) * (def.headK || 1), headK: def.headK || 1, face, clips: def.clips || {},
    /** 臉在「頭部座標」裡雕刻：眼睛固定在漣月的眼高 1.5250，實際高度再加這個位移 */
    headDy: H.eyeY - 1.5250,
    parts: { body: face.spec.beard ? [...def.parts, 'beard_kit'] : def.parts }, hairs: def.hairs, outfits: def.outfits, look: def.look, colors: def.colors, sliders: def.sliders,
    /** 站立時背彎的弧度（長者；anim/clips_elder.js 讀） */
    stoop: def.stoop || 0,
    /** 左撇子：動作整個左右對調，兵器佩在右側（anim/animator.js、avatar.js 讀） */
    lefty: !!def.lefty,
    /** 不眨眼（anim/animator.js 讀）；影子慢幾秒（51-hero-body.js 讀） */
    noBlink: !!def.noBlink, lag: def.lag || 0,
    /** 兵器相對原尺寸的大小（孩子用小一號的） */
    weaponK: def.weaponK || 1,
    /** 漣月身上的一點（靜止座標，公尺）→ 這個體格上相應的位置。揹帶、佩刀的掛點用 */
    fromHer(x, y, z, o) {
      const Y = [HER.hips[1], HER.spine[1], HER.L_upperArm[1], HER.neck[1]], Q = [J.hips[1], J.spine[1], J.L_upperArm[1], J.neck[1]]; let i = 0; while (i < 2 && y > Y[i + 1]) i++; const y2 = Q[i] + (y - Y[i]) * (Q[i + 1] - Q[i]) / (Y[i + 1] - Y[i]), c = (v, a, b) => Math.min(b, Math.max(a, v));
      const a = herTorso(c(y, Y[0], 1.29)), b = anat.torsoAt(c(y2, Q[0], Q[0] + (Q[2] - Q[0]) * 0.88)); o[0] = x * b[0] / a[0]; o[1] = y2; o[2] = z * (z > 0 ? b[1] / a[1] : b[2] / a[2]); return o;
    },
    /** 物理碰撞膠囊：由體型表推得，不用手填。cap(骨, a, b, 半徑) */
    colliders(cap) {
      const T = anat.torsoAt, k = (y, m = 1) => { const [hw, zf, zb] = T(y), r = (zf - zb) / 2 * m; return [Math.max(0.01, hw - r), (zf + zb) / 2, r]; }, flat = (b, y, m) => { const [x, z, r] = k(y, m); cap(b, [-x, y, z], [x, y, z], r); };
      cap('head', [0, H.c[1] + 0.015, H.c[2]], [0, H.c[1] - 0.045, 0], H.r[0] + 0.005); cap('neck', [0, J.neck[1] - 0.015, J.neck[2]], [0, J.head[1], J.head[2]], def.neck.rx + 0.004);
      const S = J.L_upperArm, q = (S[1] - J.hips[1]) / 0.398; flat('chest', S[1] - 0.040 * q, 0.98); flat('chest', S[1] - 0.108 * q, 0.98); flat('spine', J.spine[1] + 0.07 * q, 0.97); flat('hips', J.hips[1], 0.98);
      for (const [s, m] of [['L_', (a) => a], ['R_', mir]]) {
        const leg = (y, e = 0) => { const [cx, cz] = anat.legAt(y); return m([cx + e, y, cz]); }, lr = (y) => { const [, , a, b] = anat.legAt(y); return (a + b) / 2; }, arm = (x) => { const [cy, cz] = anat.armAt(x); return m([x, cy, cz]); }, ar = (x) => anat.armAt(x)[2];
        const y0 = J.L_thigh[1], y1 = J.L_calf[1], y2 = J.L_foot[1]; cap(s + 'thigh', leg(y0 - 0.005), leg(y1 + 0.04), lr((y0 + y1) / 2 + 0.03)); cap(s + 'calf', leg(y1), leg(y2 + 0.035), lr(y1 - 0.14 * (y1 - y2) / 0.45) * 0.98);
        const x0 = S[0], x1 = J.L_forearm[0], x2 = w[0]; cap(s + 'upperArm', arm(x0 + 0.005), arm(x1), ar((x0 + x1) / 2) * 0.99); cap(s + 'forearm', arm(x1), arm(x2), ar(x1 + (x2 - x1) * 0.35) * 0.98);
      }
    },
    /** 只給布料碰撞用的額外外廓（前擺；穿長袍時另有下擺外形，廣袖、飄帶、長髮不會陷進去）。沒有胸部碰撞體 */
    springExtra(L, v, chains = []) { const y = J.hips[1], [, zf] = anat.torsoAt(y); return [...(chains.some((c) => /skirt_side/.test(c.src.name)) ? [L('hips', 'skirtcone', v(0, y + 0.01, -0.004), v(0, y - 0.42, -0.020), 0.116, 0.165)] : []), L('hips', 'apron', v(0, y + 0.10, zf - 0.026), v(0, y - 0.16, zf - 0.012), 0.055)]; },
    /** 握持用：指骨半徑（公釐）、末節長、掌心貼柄處（靜止座標） */
    palm: { RAD: A.rad, TIP: A.tip, y: w[1] + (1.3112 - 1.321) * A.k, x: (r) => w[0] + (0.0535 - 0.50 * r / A.k) * A.k, z: w[2] + 0.0035 * A.k },
    pivot,
    /** 動作都用漣月的尺寸書寫：腳踝位移換算後，再補上兩人腳掌支點的差（她的靴有跟，他是平底） */
    footFix(a, out) { const [y, z] = pivot(a), [y0, z0] = HER_PIVOT(a); out.y += y - y0 * legK; out.z += z - z0 * legK; return out; },
    /** 滑桿與五官拉點 → 形變場（與 custom/shape.js 的 makeWarp 同介面，另帶 fx） */
    warp: (o) => bodyWarp(form, o), faceWarp: (f) => faceWarp(form, f),
  };
  return Object.freeze(form);
}
