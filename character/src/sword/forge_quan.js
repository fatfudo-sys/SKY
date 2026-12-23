// 拳套三式：金剛拳套（重甲）、虎魄爪（獸爪）、天蠶靈手（絲手套）。只做左手，右手由 arsenal.js 鏡射。
// 座標：原點＝手腕，+Y 指尖，+Z 手背，+X 拇指側。掌形 SDF 與指骨取自 parts/arms.js（換到拳套座標），手套貼著手做，不穿模。
import { GX, kit, start, torus, cone, ball, spike, IRON, pal, at } from './forge.js';

const PI = Math.PI, { lerp, clamp, smooth } = kit, V3 = GX.Vector3, X = kit.xf, Z = new V3(0, 0, 1);

/* ── 手的形狀 ── */
const HAND = {
  thumb: { j: [[.018, .013, -.0065], [.037, .033, -.017], [.049, .0515, -.0275], [.0555, .0665, -.036]], r: [.0092, .0062, .0050, .0028], up: [.62, .25, .75] },
  index: { j: [[.023, .059, .0005], [.025, .0885, .0022], [.0256, .1085, -.0002], [.0256, .1235, -.0045]], r: [.0060, .0047, .0040, .0024] },
  middle: { j: [[.0094, .062, .002], [.0096, .095, .0022], [.010, .1175, -.0018], [.0102, .1345, -.0075]], r: [.0061, .0048, .0041, .0025] },
  ring: { j: [[-.0036, .0585, -.0002], [-.0056, .089, -.0025], [-.006, .1095, -.0075], [-.0058, .125, -.0135]], r: [.0059, .0046, .0039, .0024] },
  pinky: { j: [[-.0148, .0515, -.0045], [-.0192, .0745, -.008], [-.0206, .0895, -.0125], [-.0208, .102, -.0175]], r: [.0052, .0040, .0034, .0021] },
};
const FN = Object.keys(HAND), F4 = FN.slice(1);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
/** 漸變膠囊（拳套座標） */
const capsule = (x, y, z, a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - lerp(ra, rb, t); };
const MC = [['index', .0105, .0095], ['middle', .0035, .0100], ['ring', -.0035, .0096], ['pinky', -.0095, .0088]];
function palm(x, y, z) {
  const yy = clamp(y, -.06, .015), w = smooth(-.060, .022, y), k = Math.hypot((z - lerp(.0020, -.0005, w)) / lerp(.0222, .0128, w), x / lerp(.0232, .0200, w)), e = (k - 1) * .015;
  let d = Math.hypot(Math.max(e, 0), y - yy) + Math.min(e, 0);
  for (const [n, cx, r] of MC) { const f = HAND[n]; d = smin(d, capsule(x, y, z, [cx, .012, -.0005], [f.j[0][0], f.j[0][1] - .001, f.j[0][2] - .0014], r, f.r[0] + .0012), .015); }
  d = smin(d, capsule(x, y, z, [.014, .008, -.006], [.0345, .033, -.016], .0105, .0068), .013);
  return smin(d, capsule(x, y, z, [.0295, .030, -.010], [.0225, .049, -.0035], .0042, .0046), .012);
}
/** 手套掌殼用：掌＋各指根（指節處皮膚隆起，殼要一起包住） */
const KB = F4.map((n) => { const f = HAND[n], a = f.j[0], b = f.j[1]; return [a, a.map((v, i) => lerp(v, b[i], .3)), f.r[0]]; });
function palmG(x, y, z) { const d = palm(x, y, z); if (y < .040) return d; let m = d; for (const [a, b, r] of KB) m = Math.min(m, smin(d, capsule(x, y, z, a, b, r, r * .96), .0055)); return m; }
/** 手背表面高度（off 為外擴量） */
function backZ(x, y, off) { let z = .05; for (let i = 0; i < 60; i++) { const d = palm(x, y, z) - off; if (d < 2e-4) return z; z -= Math.max(d * .9, 2e-4); if (z < -.02) break; } return -.008; }
/** 前臂（含護腕）截面：[中心 z, 半寬 x, 半高 z] */
const ARM = [[-.13, .0058, .0315, .0318], [-.115, .0060, .0312, .0314], [-.06, .0030, .0276, .0272], [-.025, .0010, .0262, .0258], [0, 0, .0246, .0238], [.02, 0, .0240, .0225]];
const arm = (y) => { let i = 0; while (i < ARM.length - 2 && y > ARM[i + 1][0]) i++; const a = ARM[i], b = ARM[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };

/* ── 通用零件 ── */
const bead = (p, r, s = 8) => { const g = new GX.SphereGeometry(r, s, Math.max(5, s * .7 | 0)); g.translate(...p); return g; };
const ring = (R, r, seg = 40, rad = 6) => new GX.TorusGeometry(R, r, rad, seg);
const flat = (R, r, seg) => X(ring(R, r, seg), { r: [PI / 2, 0, 0] }); // XZ 平面（套在手臂上）
const merge = (gs) => kit.merge(gs.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aB'].includes(k)) g.deleteAttribute(k); if (!g.attributes.aB) g.setAttribute('aB', new GX.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.uv) g.setAttribute('uv', new GX.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
/** 讓任意幾何能刻五行紋：uv=(橫向 -1..1, y)，aB=(半寬,0) */
function etch(g, hw, cx = 0, uf = null) { const P = g.attributes.position, n = P.count, uv = new Float32Array(n * 2), ab = new Float32Array(n * 2), old = g.attributes.uv; for (let i = 0; i < n; i++) { uv[i * 2] = uf ? uf(old.getX(i), old.getY(i)) : clamp((P.getX(i) - cx) / hw, -1, 1); uv[i * 2 + 1] = P.getY(i); ab[i * 2] = hw; } g.setAttribute('uv', new GX.BufferAttribute(uv, 2)); g.setAttribute('aB', new GX.BufferAttribute(ab, 2)); return g; }
const shellU = (ux) => kit.shellUV([ux, 0])[0] * 2 - 1;
/** 甲片／爪／花瓣用：紋槽收在中線，兩側露出本色 */
const rim = (u) => .62 + .34 * Math.min(1, Math.abs(u));
const lit = (ux) => rim(shellU(ux));
/** 掛件：可指定指骨 */
const put = (s, mat, geo, bone, anim) => { for (const g of [geo].flat()) s.parts.push({ mat, geo: g, bone, anim }); };
/** 手掌殼：貼著掌形外擴；腕側要蓋過衣服護腕所以較厚 */
function palmShell(s, mat, y0, y1, off = .0018, wOff = .0048) {
  const g = kit.fromSDF((p) => Math.max(palmG(p[0], p[1], p[2]) - lerp(wOff, off + .0007, smooth(.030, .048, p[1])) - .0017 * smooth(.008, .024, p[0]) * smooth(.008, .022, p[1]) /* 虎口隨拇指鼓動，多留餘量 */, y0 - p[1], p[1] - y1), [[-.036, y0 - .006, -.034], [.05, y1 + .006, .036]], .0031, { normalEps: .0012 });
  put(s, mat, mat === 'blade' ? etch(g, .026) : g);
  // 指根關節球：以轉軸為心，手指彎曲時不露膚
  F4.forEach((n, i) => { const f = HAND[n], a = f.j[0]; put(s, mat, bead(a, f.r[0] + off + .0024, 12)); if (i) { const b = HAND[F4[i - 1]].j[0]; put(s, mat, bead([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .0030, (a[2] + b[2]) / 2 + .0010], .0065, 10)); put(s, mat, bead([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .0045, (a[2] + b[2]) / 2 - .0040], .0062, 10)); } }); // 含指蹼（手背、掌心各一顆）
  put(s, mat, bead(HAND.thumb.j[1], HAND.thumb.r[1] + off + .0018, 12), 'thumb1');
}
/** 指節座標 */
function seg(n, i) { const f = HAND[n], a = new V3(...f.j[i - 1]), b = new V3(...f.j[i]), d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const u = new V3(...(f.up || [0, 0, 1])); u.addScaledVector(d, -u.dot(d)).normalize(); const sd = new V3().crossVectors(d, u); return { a, b, d, u, s: sd, L, r0: f.r[i - 1], r1: f.r[i], bone: n + i }; }
/** 指節上的點：t 沿指節、h 向指背、w 向側邊 */
const fp = (q, t, h = 0, w = 0) => q.a.clone().addScaledVector(q.d, q.L * t).addScaledVector(q.u, h).addScaledVector(q.s, w);
/** 指套（整圈） */
function sheath(s, mat, n, i, off = .0016, t0 = 0, t1 = 1, anim) {
  const q = seg(n, i), r = (t) => lerp(q.r0, q.r1, lerp(t0, t1, t)) + off;
  put(s, mat, kit.tube([fp(q, t0).toArray(), fp(q, (t0 + t1) / 2).toArray(), fp(q, t1).toArray()], r, { segs: 5, radial: 10, up: q.u.toArray() }), q.bone, anim);
  put(s, mat, bead(fp(q, t0).toArray(), r(0) * .99, 10), q.bone);
  if (t1 >= 1) put(s, mat, bead(fp(q, t1).toArray(), r(1) * .99, 10), q.bone);
}
/** 指背甲片：罩住指節上半的弧片 */
function lame(s, mat, n, i, { off = .0032, t0 = .02, t1 = 1.02, arc = 1.35, th = .0016, peak = .0012, point = 0 } = {}) {
  const q = seg(n, i), g = kit.shell((u, v) => { const a = (u * 2 - 1) * arc, r = lerp(q.r0, q.r1, v) + off + peak * Math.max(0, 1 - Math.abs(u * 2 - 1) * 2.5) + (1 - v) * .0007, t = lerp(t0, t1, v) + point * (1 - Math.abs(u * 2 - 1)) * v; return fp(q, t, Math.cos(a) * r, Math.sin(a) * r); }, 6, 3, { thickness: th });
  put(s, mat, mat === 'blade' ? etch(g, q.r0 + off, 0, lit) : g, q.bone);
}
/** 指上環 */
function finRing(s, mat, n, i, t, rr = .0012, off = .0022) { const q = seg(n, i), g = ring(lerp(q.r0, q.r1, t) + off, rr, 18, 5); g.applyQuaternion(new GX.Quaternion().setFromUnitVectors(Z, q.d)); g.translate(...fp(q, t).toArray()); put(s, mat, g, q.bone); }
/** 手背甲片：u 橫、v 沿指向，貼著掌背再隆起 */
function backPlate(s, mat, { y0, y1, hw, cx = () => .003, off = .0052, dome = .002, th = .0022, lo = null, hi = null, nu = 14, nv = 14 }) {
  const g = kit.shell((u, v) => { const x1 = u * 2 - 1, y = lerp(y0 + (lo ? lo(x1) : 0), y1 + (hi ? hi(x1) : 0), v), x = cx(y) + x1 * hw(y); return [x, y, backZ(x, y, off) + dome * Math.max(0, 1 - x1 * x1)]; }, nu, nv, { thickness: th });
  put(s, mat, mat === 'blade' ? etch(g, hw((y0 + y1) / 2), cx((y0 + y1) / 2), shellU) : g);
}
/** 手背襯片：蓋住衣服護腕伸到手背的金滾邊 */
const flap = (s, mat) => backPlate(s, mat, { y0: -.008, y1: .040, hw: (y) => .0195 - .004 * smooth(.020, .040, y), off: .0068, dome: .0006, th: .0018, hi: (x) => -.006 * x * x });
/** 手背斜纏／鐵骨：控制點 [x, y] 貼著掌背走 */
const onBack = (pts, off) => { const c = kit.curve(pts.map(([x, y]) => [x, y, 0])); return Array.from({ length: 9 }, (_, i) => { const q = c(i / 8); return [q.x, q.y, backZ(q.x, q.y, off)]; }); };
function strap(s, mat, pts, w, off = .0078, th = .0013) { const g = kit.ribbon(onBack(pts, off), [1, 0, 0], () => w, { segs: 16, nu: 3, thickness: th }); put(s, mat, mat === 'blade' ? etch(g, .026) : g); }
/** 虎紋：貼在護臂上的斜條 */
function stripes(s, mat, ex) { const gs = []; [-.040, -.027, -.014].forEach((yc, j) => { for (let k = 0; k < 6; k++) { const a0 = (k + j * .5) / 6 * 2 * PI; gs.push(kit.shell((u, v) => { const x = u * 2 - 1, a = a0 + x * .42, y = yc + .006 * x + (v - .5) * .0068 * (1 - x * x) , [zc, rx, rz] = arm(y); return [Math.sin(a) * (rx + ex), y, zc + Math.cos(a) * (rz + ex)]; }, 6, 1, { thickness: .0008 })); } }); put(s, mat, merge(gs), 'forearm'); }
/** 沿手臂的護臂筒；ex(v) 外擴量，cut(角度) 兩端花口 */
function cuff(s, mat, y0, y1, ex, { th = .0022, lo = null, hi = null, nu = 36, nv = 6, bone = 'forearm' } = {}) {
  const g = kit.shell((u, v) => { const a = u * 2 * PI, y = lerp(y0 + (lo ? lo(a) : 0), y1 + (hi ? hi(a) : 0), v), [zc, rx, rz] = arm(y), e = typeof ex === 'function' ? ex(v, a) : ex; return [Math.sin(a) * (rx + e), y, zc + Math.cos(a) * (rz + e)]; }, nu, nv, { thickness: th, closedU: true });
  put(s, mat, mat === 'blade' ? etch(g, .03, 0, (ux) => Math.min(.96, .52 + Math.abs(Math.sin(kit.shellUV([ux, 0])[0] * 2 * PI)) * 1.3)) : g, bone);
}
/** 護臂上的橢圓箍 */
function band(s, mat, y, ex, r = .0022, bone = 'forearm') { const [zc, rx, rz] = arm(y); put(s, mat, X(flat(1, r / rx, 44), { p: [0, y, zc], s: [rx + ex, rx + ex, rz + ex] }), bone); }
/** 繞手臂一圈的花瓣／甲葉：由 y 往 dir 方向長 L，末端外翻 flare */
function crown(s, mat, n, y, L, W, flare, { off = 0, ex = .003, th = .0014, dir = -1, bone = 'forearm', sharp = .9 } = {}) {
  const gs = Array.from({ length: n }, (_, k) => { const a0 = off + k / n * 2 * PI; return kit.shell((u, v) => { const x = u * 2 - 1, q = W * Math.pow(Math.max(0, Math.sin(PI * lerp(.42, 1, v))), sharp) + 1e-4, yy = y + dir * L * v, [zc, rx, rz] = arm(yy), e = ex + flare * v * v - .002 * x * x, a = a0 + x * q / rx * (dir < 0 ? -1 : 1); return [Math.sin(a) * (rx + e), yy, zc + Math.cos(a) * (rz + e)]; }, 4, 6, { thickness: th }); });
  const g = merge(gs); put(s, mat, mat === 'blade' ? etch(g, .012, 0, lit) : g, bone);
}
/** 立體花瓣：由 c 出發，朝 XY 平面角度 a（0 指向 +Y），仰角 tilt→tilt+curl */
function petal(c, a, L, W, tilt, curl = .5, th = .0012) {
  const dx = Math.sin(a), dy = Math.cos(a);
  return kit.shell((u, v) => { const x = u * 2 - 1, q = W * Math.pow(Math.max(0, Math.sin(PI * lerp(.14, 1, v))), .85) + 1e-4, t = tilt + curl * v, al = v * L * Math.cos(t); return [c[0] + dx * al + dy * x * q, c[1] + dy * al - dx * x * q, c[2] + v * L * Math.sin(t) + .28 * x * x * q]; }, 6, 8, { thickness: th });
}
const bloom = (g) => etch(g, .012, 0, lit);
const lotus = (c, n, L, W, tilt, curl, off = 0) => merge(Array.from({ length: n }, (_, i) => bloom(petal(c, off + i / n * 2 * PI, L, W, tilt, curl))));
/** 鏈珠 */
const chain = (pts, r = .0012, step = .0031) => { const c = kit.curve(pts), n = Math.max(2, Math.round(c.len() / step)); return merge(Array.from({ length: n + 1 }, (_, i) => bead(c(i / n).toArray(), r * (i % 3 === 0 ? 1.35 : 1), 6))); };
/** 彎爪：由 p 沿 d 伸出、向 -u 勾；菱形截面 */
function talon(p, d, u, L, r, hook = .45, flatK = .55) {
  const P = (t) => p.clone().addScaledVector(d, L * t * (1 - .12 * t)).addScaledVector(u, L * (.16 * Math.sin(PI * t * .8) - hook * t * t * t)).toArray();
  const g = kit.tube(Array.from({ length: 7 }, (_, i) => P(i / 6)), (t) => { const k = r * Math.pow(1 - t, .7) + 1e-5; return [k * flatK, k]; }, { segs: 14, radial: 8, up: u.toArray() });
  return etch(g, .012, 0, (a) => rim(Math.cos(a * 2 * PI)));
}
const oct = (p, r, sc = [1, 1, 1]) => X(new GX.OctahedronGeometry(r, 0), { p, s: sc });
const cylY = (r0, r1, L, p = [0, 0, 0], s = 10) => { const g = new GX.CylinderGeometry(r1, r0, L, s); g.translate(...p); return g; };
/** 金剛杵（沿 Y，置中，全長約 2L） */
function vajra(L, w) {
  const gs = [bead([0, 0, 0], w * .62, 12), cylY(w * .30, w * .30, L * .9)];
  for (const m of [1, -1]) {
    gs.push(bead([0, m * L * .42, 0], w * .42, 10), X(flat(w * .46, w * .11, 16), { p: [0, m * L * .30, 0] }), cone([0, m * L * .45, 0], [0, m, 0], L * .62, w * .22));
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, c = Math.cos(a), sn = Math.sin(a), R = (rr, y) => [c * rr, m * y, sn * rr]; gs.push(kit.tube([R(w * .2, L * .44), R(w * 1.0, L * .60), R(w * .92, L * .82), R(w * .12, L * 1.0)], (t) => w * .19 * (1 - .65 * t) + 1e-5, { segs: 10, radial: 5 })); }
  }
  return merge(gs);
}
const moved = (g, p, r = [0, 0, 0], s = 1) => X(g, { p, r, s });
const finish = (s, len, w) => { s.len = len; s.half = (y) => { const k = 1 - .85 * smooth(len * .42, len, y); return [-w * k, (w + .005) * k]; }; return s; };

/* ══ 一、金剛拳套：重甲護手、金剛杵、法輪 ══ */
const P_JG = [
  { ...IRON, blade: ['#8f969e', '#383c46'], dark: ['#7c5a40', '#36241a'], grip: ['#8a6a4c', '#3c2a20'] },
  pal(['#b07c4c', '#46281a'], ['#c9924e', '#553418'], ['#5c4038', '#241616'], ['#7c3226', '#32100e']),
  pal(['#bc8c40', '#4e2e0c'], ['#e0a844', '#6c4010'], ['#6e2a24', '#2a0c0e'], ['#8c2a1e', '#3a0e0c']),
  pal(['#d4a448', '#663808'], ['#f4bc48', '#7c4608'], ['#76201e', '#2c080c'], ['#a22c20', '#420e0c']),
  pal(['#dca838', '#723c06'], ['#fcc844', '#90500a'], ['#8a1c22', '#36060e'], ['#c43224', '#ffd880']),
];
function jingang(T) {
  const s = start(P_JG, T), big = at(T, 0, 0, .0006, .0016, .0024);
  if (T === 0) {
    palmShell(s, 'dark', -.004, .063, .0018);
    for (const n of F4) sheath(s, 'dark', n, 1, .0016, 0, .62);
    sheath(s, 'dark', 'thumb', 2, .0016, 0, .5);
    for (const n of F4) finRing(s, 'grip', n, 1, .56, .0012, .0020);
    cuff(s, 'dark', -.045, .002, (v) => .0022 + .0008 * Math.sin(v * 22));
    for (const y of [-.040, -.031, -.022, -.008]) band(s, 'grip', y, .0036, .0020);
    flap(s, 'dark');
    // 鐵指扣：指根一道鐵梁、四顆鐵錘與指圈
    const kn = F4.map((n) => { const j = HAND[n].j[0]; return [j[0], j[1] - .001, j[2] + .0100]; });
    put(s, 'blade', etch(kit.tube([[kn[0][0] + .007, kn[0][1] - .004, kn[0][2] - .003], ...kn, [kn[3][0] - .007, kn[3][1] - .004, kn[3][2] - .004]], () => .0040, { segs: 28, radial: 10 }), .030, 0, () => .9));
    for (const p of kn) put(s, 'blade', etch(X(bead([0, 0, 0], .0056, 12), { p: [p[0], p[1] + .001, p[2] + .0022], s: [.95, 1, .9] }), .006, p[0]));
    for (const n of F4) finRing(s, 'blade', n, 1, .26, .0022, .0024);
    for (const m of [1, -1]) strap(s, 'grip', [[.003 - m * .019, .004], [.003, .024], [.003 + m * .019, .045]], .0030, .0090, .0018);
    return finish(s, .14, .030);
  }
  // 皮襯手衣
  palmShell(s, 'dark', -.006, .064, .002);
  for (const n of FN) for (const i of n === 'thumb' ? [2, 3] : [1, 2, 3]) sheath(s, 'dark', n, i, i === 1 ? .0020 : .0014);
  // 手背主甲
  backPlate(s, 'blade', { y0: .002, y1: .056, hw: (y) => lerp(.0205, .027 + big, smooth(.002, .05, y)), off: .0056, dome: .0028 + big * .5, th: .0030, lo: (x) => .012 * x * x - .004 * (1 - Math.abs(x)), hi: (x) => .004 * Math.cos(x * PI * 2.5) - .002, nu: 20 });
  // 指甲冑
  for (const n of FN) {
    const th = n === 'thumb';
    if (!th) lame(s, 'metal', n, 1, { off: .0036 + big, t0: .16, t1: .84, arc: 1.2, point: .22, peak: .0022 });
    lame(s, T >= 2 ? 'blade' : 'metal', n, 2, { off: .0030 + big, t0: .08, t1: .86, arc: 1.25, point: .18, peak: .0018 });
    if (T >= 2) lame(s, 'metal', n, 3, { off: .0028 + big, t0: .0, t1: 1.08, arc: 1.6, point: T >= 3 ? .45 : .2 });
    if (T >= 2 && !th) finRing(s, 'metal', n, 2, .04, .0014 + big * .3, .0032 + big);
  }
  // 指節護錘
  for (const n of F4) {
    const j = HAND[n].j[0], y = j[1] - .002, z = j[2] + .0105 + big;
    put(s, 'metal', X(bead([0, 0, 0], .0066 + big * .6, 14), { p: [j[0], y, z], s: [1, 1.15, .82] }));
    if (T >= 2) { const L = at(T, 0, 0, .013, .022, .028); put(s, 'metal', cone([j[0], y + .001, z + .002], [0, .75, .66], L, .0042)); if (T >= 3) put(s, 'metal', X(flat(.0040, .0011, 14), { p: [j[0], y + .0045, z + .0055], r: [.85, 0, 0] })); }
    else put(s, 'dark', bead([j[0], y, z + .0052], .0022, 8));
  }
  // 護臂
  const y0 = at(T, 0, -.056, -.066, -.076, -.082), fl = at(T, 0, .006, .008, .012, .015);
  cuff(s, 'blade', y0, -.006, (v) => .0030 + fl * (1 - v) * (1 - v), { lo: (a) => -.008 * Math.pow(Math.max(0, Math.cos(a)), 2) - (T >= 2 ? .006 * Math.pow(Math.abs(Math.sin(a * 4)), .5) : 0) });
  cuff(s, 'dark', -.012, .006, .0026);
  for (const [y, e, r] of [[y0 + .001, .0036 + fl * .9, .0028], [-.008, .0052, .0026], [(y0 - .008) / 2, .0048 + fl * .25, .0018]]) band(s, 'metal', y, e, r);
  for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI + PI / 8, y = -.008, [zc, rx, rz] = arm(y); put(s, 'metal', bead([Math.sin(a) * (rx + .0075), y, zc + Math.cos(a) * (rz + .0075)], .0028), 'forearm'); }
  const bz = (y, h = 0) => backZ(.003, y, .0056) + .0045 + big * .5 + h;
  if (T === 1) { const z = bz(.028); put(s, 'metal', [X(ring(.0105, .0022, 32), { p: [.003, .028, z] }), X(bead([0, 0, 0], .006, 14), { p: [.003, .028, z], s: [1, 1, .65] })]); for (let k = 0; k < 4; k++) put(s, 'metal', spike([.003 + Math.sin(k * PI / 2) * .010, .028 + Math.cos(k * PI / 2) * .010], k * PI / 2, .010, .0036, 0, { th: .002, z })); return finish(s, .145, .034); }
  // 手背金剛杵（十字）＋寶珠
  const z = bz(.029, .002), vl = at(T, 0, 0, .026, .029, .031);
  put(s, 'metal', moved(vajra(vl, .0070 + big * .5), [.003, .029, z])); put(s, 'metal', moved(vajra(vl * .66, .0054), [.003, .029, z - .0015], [0, 0, PI / 2]));
  put(s, 'metal', X(ring(.0112, .0020, 32), { p: [.003, .029, z + .003] })); put(s, 'gem', X(oct([0, 0, 0], .0082, [1, 1, .8]), { p: [.003, .029, z + .0055] }));
  crown(s, 'metal', 10, y0 + .006, .022 + .003 * T, .0100, .008 + .002 * T);
  if (T >= 3) {
    crown(s, 'blade', 8, -.022, .030, .0105, .012, { off: PI / 8, ex: .006 });
    // 兩側護翼
    for (const m of [1, -1]) for (let i = 0; i < T - 1; i++) { const x = m * (.029 + .002 * i) + .003; put(s, i % 2 ? 'metal' : 'blade', spike([x, .006 + i * .012], m * (.75 - .2 * i), .038 - .004 * i + .004 * (T - 3), .0075, m * -.010, { th: .0026, z: .008, sec: 'diamond', base: .5 })); }
    // 浮空金剛杵
    for (const m of [1, -1]) put(s, 'metal', vajra(.030 + .004 * (T - 3), .0085), 'hand', { p: [m * .058 + .003, .030, .012], bob: .006, ph: m, spin: m * 1.1 });
    for (const m of [1, -1]) put(s, 'gem', oct([0, 0, 0], .0068, [1, 1.5, 1]), 'hand', { p: [m * .058 + .003, .075, .012], bob: .008, ph: m + 2, spin: 1.6 });
  }
  if (T >= 4) {
    // 背後法輪
    const R = .070, wheel = [ring(R, .0042, 72, 8), ring(R * .76, .0022, 64, 6)], nodes = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI, c = Math.cos(a), sn = Math.sin(a); wheel.push(moved(cylY(.0022, .0022, R * .5, [0, R * .52, 0], 8), [0, 0, 0], [0, 0, -a]), moved(cone([0, R + .002, 0], [0, 1, 0], .022, .0064), [0, 0, 0], [0, 0, -a]), bead([sn * R, c * R, 0], .0068, 10), bead([sn * R * .60, c * R * .60, 0], .0040, 8)); nodes.push(oct([sn * R, c * R, .0062], .0040)); }
    const an = { p: [.003, .034, -.040], spin3: [0, 0, .45] };
    put(s, 'metal', merge(wheel), 'hand', an); put(s, 'gem', merge(nodes), 'hand', an); put(s, 'glow', ring(R * .88, .0014, 96, 4), 'hand', an);
    // 腕間念珠
    put(s, 'metal', merge(Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * PI; return bead([Math.sin(a) * .055, 0, Math.cos(a) * .055], .0054, 10); })), 'hand', { p: [0, -.026, .002], spin: .55, bob: .004 });
    put(s, 'glow', flat(.055, .0009, 72), 'hand', { p: [0, -.026, .002], bob: .004 });
  }
  return finish(s, at(T, 0, 0, .15, .158, .165), .036 + big);
}

/* ══ 二、虎魄爪：虎首護手、彎爪、琥珀靈爪 ══ */
const P_HP = [
  { ...IRON, grip: ['#8c6c48', '#3a281a'], dark: ['#6c5440', '#2c2018'] },
  pal(['#d8d4cc', '#5c5450'], ['#c08448', '#563018'], ['#4c3426', '#1e120e'], ['#9a6a34', '#402814']),
  pal(['#f6e0b8', '#8c5828'], ['#d89444', '#683814'], ['#3c2620', '#140c0a'], ['#a8641c', '#3c1c0c']),
  pal(['#ffe4ac', '#a45c18'], ['#f0ac48', '#7c4010'], ['#44201a', '#180806'], ['#c06418', '#46180a']),
  pal(['#fff2c8', '#d06c10'], ['#ffd068', '#a4540e'], ['#551c14', '#1e0604'], ['#e07814', '#ffe09a']),
];
function hupo(T) {
  const s = start(P_HP, T), CL = at(T, .022, .032, .042, .052, .062), big = at(T, 0, 0, .0005, .0012, .002);
  palmShell(s, 'dark', -.005, .064, .0019);
  for (const n of FN) for (const i of n === 'thumb' ? [2, 3] : [1, 2, 3]) sheath(s, 'dark', n, i, i === 1 ? .0020 : T === 0 && i === 2 ? .0008 : .0013);
  // 指尖爪
  for (const n of FN) {
    const q = seg(n, 3), L = CL * (n === 'pinky' ? .82 : n === 'thumb' ? .85 : 1);
    put(s, 'blade', talon(fp(q, .45, q.r1 + .0024), q.d, q.u, L, .0050 + .0003 * T, .72), q.bone);
    lame(s, T ? 'metal' : 'dark', n, 3, { off: .0022, t0: -.02, t1: .80, arc: 2.0, peak: .0006 });
    finRing(s, T ? 'metal' : 'dark', n, 3, .10, .0014, .0024);
    if (T >= 2) lame(s, 'blade', n, 2, { off: .0028, t0: .08, t1: .92, arc: 1.4, point: .25 });
    if (T >= 1 && n !== 'thumb') { lame(s, 'metal', n, 1, { off: .0032, t0: .24, t1: .84, arc: .95, point: .28, peak: .0022 }); }
    if (T >= 3 && n !== 'thumb') { const q1 = seg(n, 2); put(s, 'metal', cone(fp(q1, .25, q1.r0 + .0036).toArray(), q1.u.clone().addScaledVector(q1.d, -.7).toArray(), .012 + .002 * (T - 3), .0028), q1.bone); }
  }
  // 腕帶與獸毛
  cuff(s, 'dark', -.052, .002, .0026);
  if (T) stripes(s, 'grip', .0042); else for (const y of [-.036, -.026, -.018]) band(s, 'grip', y, .0038, .0024);
  band(s, T ? 'metal' : 'dark', -.050, .0044, .0026); band(s, T ? 'metal' : 'dark', -.006, .0042, .0022);
  const fur = (n, y, L, mat, flare, off = 0) => crown(s, mat, n, y, L, .0052, flare, { off, sharp: 1.5, th: .0016, ex: .004 });
  if (T === 0) {
    flap(s, 'dark');
    // 三道鐵爪骨：腕皮帶一路接到指根
    for (const n of ['index', 'middle', 'ring']) { const j = HAND[n].j[0]; strap(s, 'blade', [[.003 + (j[0] - .003) * .35, .008], [.003 + (j[0] - .003) * .75, .034], [j[0], j[1] + .001]], .0031, .0086, .0022); put(s, 'dark', bead([j[0], j[1] - .002, backZ(j[0], j[1] - .002, .0086) + .0022], .0030)); }
    strap(s, 'grip', [[-.015, .040], [.003, .043], [.019, .040]], .0046, .0090, .0022);
    return finish(s, .15, .028);
  }
  fur(16, -.050, .016 + .004 * T, 'dark', .007 + .0015 * T);
  if (T >= 2) fur(14, -.046, .014 + .003 * T, 'metal', .010 + .0015 * T, PI / 14);
  // 手背甲
  backPlate(s, 'blade', { y0: .004, y1: .058, hw: (y) => lerp(.021, .027 + big, smooth(.004, .05, y)), off: .0054, dome: .0022, th: .0028, lo: (x) => .010 * Math.abs(x), hi: (x) => -.007 * Math.abs(Math.sin(x * PI * 1.5)) });
  const zz = (x, y, h = 0) => backZ(x, y, .0054) + .0030 + h;
  if (T === 1) {
    // 三道爪痕紋與銅釘
    for (const i of [-1, 0, 1]) { const pts = Array.from({ length: 6 }, (_, k) => { const t = k / 5, x = .004 + i * .009 - .006 * t + .010 * t * t, y = .012 + .036 * t; return [x, y, zz(x, y, .0006)]; }); put(s, 'metal', kit.tube(pts, (t) => .0026 * Math.sin(PI * lerp(.06, .94, t)), { segs: 14, radial: 6 })); }
    for (const x of [-.016, .003, .022]) put(s, 'metal', bead([x, .008, zz(x, .008)], .0036));
    return finish(s, .165, .032);
  }
  // 虎首
  const k = at(T, 0, 0, 1.0, 1.16, 1.28), cx = .003, cy = .030, z = zz(cx, cy, .0012), P = (x, y, h = 0) => [cx + x * k, cy + y * k, z + h * k];
  put(s, 'metal', X(kit.plate([[0, .019], [.009, .017], [.013, .023], [.019, .0255], [.0245, .022], [.0255, .015], [.022, .009], [.026, -.001], [.028, -.009], [.015, -.012], [.009, -.022], [0, -.025], [-.009, -.022], [-.015, -.012], [-.028, -.009], [-.026, -.001], [-.022, .009], [-.0255, .015], [-.0245, .022], [-.019, .0255], [-.013, .023], [-.009, .017]], .007, .0022), { p: P(0, 0), s: k }));
  for (const m of [1, -1]) {
    put(s, 'dark', X(bead([0, 0, 0], .0048 * k, 12), { p: P(m * .0182, .0180, .0040), s: [1, 1, .45] }));
    put(s, 'metal', kit.tube([P(m * .002, .002, .007), P(m * .011, .010, .009), P(m * .021, .009, .005)], (t) => .0028 * k * (1 - .5 * t), { segs: 10, radial: 6 }));
    put(s, 'gem', X(bead([0, 0, 0], .0042 * k, 12), { p: P(m * .0098, .0026, .0062), r: [0, 0, m * .42], s: [1.45, .72, .8] }));
    put(s, 'dark', oct(P(m * .0098, .0026, .0094), .0016 * k, [.5, 1.6, .5]));
    put(s, 'blade', etch(cone(P(m * .0070, -.017, .006), [m * .06, 1, .12].map((v, i) => i === 1 ? -v : v), .016 * k, .0027 * k), .004, cx));
    for (const [y, a, L] of [[-.002, 1.55, .013], [-.011, 1.9, .011]]) put(s, 'dark', spike([cx + m * .015 * k, cy + y * k], m * a, L * k, .0030 * k, 0, { th: .0016, z: z + .0036 }));
  }
  put(s, 'dark', X(bead([0, 0, 0], .0062 * k, 12), { p: P(0, -.0085, .0060), s: [1.15, .75, .8] }));
  put(s, 'metal', X(bead([0, 0, 0], .0068 * k, 12), { p: P(0, -.0155, .0046), s: [1.4, .72, .7] }));
  for (const [y, w, h] of [[.0150, .0062, .0012], [.0108, .0050, .0011], [.0066, .0066, .0012], [.0108, .0012, .0054]]) put(s, 'dark', X(bead([0, 0, 0], 1, 10), { p: P(0, y, .0052), s: [w * k, h * k, .0018 * k] })); // 王字
  // 鬃毛
  const nm = at(T, 0, 0, 3, 5, 6); for (const m of [1, -1]) for (let i = 0; i < nm; i++) { const v = i / (nm - 1); put(s, i % 2 ? 'blade' : 'metal', spike([cx + m * .022 * k, cy + (.012 - .030 * v) * k], m * lerp(.75, 2.35, v), (.017 + .004 * T) * (1 - .25 * Math.abs(v - .4)), .0050 + .0004 * T, m * .006, { th: .0024, z: z - .004 - .0006 * i, base: .6 })); }
  if (T >= 3) {
    // 指根背爪
    for (const n of ['index', 'middle', 'ring']) { const j = HAND[n].j[0]; put(s, 'blade', talon(new V3(j[0], j[1] - .006, j[2] + .0125), new V3(0, .93, .37).normalize(), new V3(0, -.37, .93).normalize(), (.040 + .012 * (T - 3)) * (n === 'middle' ? 1.18 : 1), .0050, .16, .4)); put(s, 'metal', X(flat(.0052, .0016, 16), { p: [j[0], j[1] - .004, j[2] + .0132], r: [.38, 0, 0] })); }
    // 浮空獠牙
    for (const m of [1, -1]) for (let i = 0; i < 2; i++) put(s, i ? 'metal' : 'blade', talon(new V3(0, -.024, 0), new V3(m * .25, 1, 0).normalize(), new V3(m, -.25, 0).normalize(), .060 - .014 * i + .006 * (T - 3), .0064 - .001 * i, .42, .45), 'hand', { p: [cx + m * (.045 + .008 * i), .030 - .040 * i, .004], bob: .006, ph: m + i * 2, sway: m * .003 });
  }
  if (T >= 4) {
    // 爪影與虎魄
    for (const m of [1, -1]) for (let i = 0; i < 3; i++) { const a = m * (.30 + .40 * i), d = new V3(Math.sin(a), Math.cos(a), 0), u = new V3(Math.cos(a) * m, -Math.sin(a) * m, 0), o = d.clone().multiplyScalar(.060); put(s, 'crystal', talon(o, d, u, .092 - .016 * i, .0125 - .0018 * i, .30, .22), 'hand', { p: [cx, .040, -.026], bob: .005, ph: i * .7 }); put(s, 'glow', talon(o.clone().addScaledVector(d, .006), d, u, (.092 - .016 * i) * .78, .0022, .30, .5), 'hand', { p: [cx, .040, -.026], bob: .005, ph: i * .7 }); }
    put(s, 'gem', oct([0, 0, 0], .0085, [1, 1.6, 1]), 'hand', { p: [cx, .182, -.012], bob: .006, spin: 1.1 });
    put(s, 'gem', merge(Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 2 * PI; return oct([Math.sin(a) * .060, .008 * Math.sin(a * 3), Math.cos(a) * .060], .0058, [1, 1.3, 1]); })), 'hand', { p: [0, -.016, 0], spin: .8 });
    put(s, 'glow', flat(.060, .0009, 72), 'hand', { p: [0, -.016, 0] });
  }
  return finish(s, at(T, 0, 0, .175, .185, .195), .036 + big);
}

/* ══ 三、天蠶靈手：素絲手衣、指環細鏈、手背蓮華、浮花 ══ */
const P_TC = [
  pal(['#b4a68c', '#62543e'], ['#8a7a63', '#3d342b'], ['#d2c6ac', '#86785e'], ['#8c7458', '#463828']),
  pal(['#bce6d6', '#3e8274'], ['#dce0ea', '#68708a'], ['#ccd2e4', '#646c98'], ['#74a0b8', '#305470']),
  pal(['#c8f0ee', '#3c849c'], ['#f0dca4', '#8a6c3c'], ['#cdc6e8', '#665c9c'], ['#9a8cc8', '#473a78']),
  pal(['#ffd4ec', '#a84c8c'], ['#ffe4a8', '#a47840'], ['#cfbce8', '#6e549e'], ['#b884cc', '#583074']),
  pal(['#ffdcf0', '#d0509c'], ['#ffecb4', '#bc8844'], ['#d8c0ee', '#74589e'], ['#e890c0', '#ffe8b0']),
];
function tiancan(T) {
  const s = start(P_TC, T);
  if (T === 0) {
    palmShell(s, 'dark', -.004, .062, .0014, .0046);
    for (const n of F4) sheath(s, 'dark', n, 1, .0010, 0, .55);
    sheath(s, 'dark', 'thumb', 2, .0010, 0, .4);
    for (const n of F4) finRing(s, 'grip', n, 1, .50, .0011, .0014);
    cuff(s, 'dark', -.040, .002, .0018);
    flap(s, 'dark');
    for (const y of [-.038, -.031, -.006]) band(s, 'grip', y, .0032, .0014);
    // 素麻布條在手背交纏
    for (const [m, o] of [[1, .0082], [-1, .0094]]) strap(s, 'blade', [[.003 - m * .019, .002], [.003, .026], [.003 + m * .019, .048]], .0046, o);
    strap(s, 'blade', [[-.019, .047], [.003, .051], [.024, .047]], .0038, .0086);
    for (const m of [1, -1]) put(s, 'grip', kit.ribbon([[m * .004, -.038, .030], [m * .012, -.047, .032], [m * .017, -.058, .033]], [1, 0, 0], (t) => .0030 * (1 - .4 * t), { segs: 10, nu: 2, thickness: .001 }), 'forearm');
    return finish(s, .14, .027);
  }
  palmShell(s, 'dark', -.006, .064, .0014, .0046);
  for (const n of FN) for (const i of n === 'thumb' ? [2, 3] : [1, 2, 3]) sheath(s, 'dark', n, i, i === 1 ? .0019 : .0009);
  const cx = .003, cy = .030, z = backZ(cx, cy, .0052) + .0015;
  // 腕釧與薄紗袖口
  const y0 = at(T, 0, -.040, -.050, -.058, -.064);
  cuff(s, 'dark', y0, .002, .0016);
  band(s, 'metal', -.004, .0038, .0020); band(s, 'metal', -.013, .0036, .0011); band(s, 'metal', y0 + .002, .0036, .0018);
  crown(s, T >= 3 ? 'blade' : 'metal', 9, -.010, .016 + .006 * T, .0085 + .0006 * T, .006 + .002 * T, { ex: .0040, sharp: 1.1 });
  if (T >= 2) crown(s, 'crystal', 9, y0 + .006, .022 + .005 * T, .0115, .014 + .003 * T, { off: PI / 9, ex: .0036, th: .0008 });
  for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI, [zc, rx, rz] = arm(-.004); put(s, T >= 2 ? 'gem' : 'metal', bead([Math.sin(a) * (rx + .0056), -.004, zc + Math.cos(a) * (rz + .0056)], .0024), 'forearm'); }
  // 指尖絲紋與指環
  for (const n of F4) { finRing(s, 'metal', n, 1, .42, .0012, .0017); if (T >= 2) put(s, 'gem', bead(fp(seg(n, 1), .42, seg(n, 1).r0 + .0030).toArray(), .0022), n + '1'); }
  finRing(s, 'metal', 'thumb', 2, .4, .0012, .0017);
  if (T === 1) {
    // 含苞蓮
    for (const [a, L] of [[0, .030], [-.55, .024], [.55, .024]]) put(s, 'blade', bloom(petal([cx, cy - .012, z + .001], a, L, .0090, .22, .45)));
    for (const m of [1, -1]) put(s, 'blade', bloom(petal([cx, cy - .012, z], m * 1.35, .018, .0060, .12, .3)));
    put(s, 'gem', bead([cx, cy - .012, z + .004], .0046, 14));
    for (const n of F4) { const j = HAND[n].j[0]; put(s, 'metal', chain([[cx, cy - .012, z], [(cx + j[0]) / 2, .040, backZ((cx + j[0]) / 2, .040, .0050) + .001], [j[0], j[1], j[2] + .0090]], .00085)); }
    return finish(s, .14, .030);
  }
  // 手背蓮華
  const k = at(T, 0, 0, 1, 1.12, 1.22);
  put(s, 'blade', lotus([cx, cy, z + .0008], 8, .023 * k, .0078 * k, .10, .42));
  put(s, 'metal', lotus([cx, cy, z + .0030], 6, .0165 * k, .0062 * k, .40, .55, PI / 6));
  if (T >= 3) put(s, 'crystal', lotus([cx, cy, z - .0004], 8, .034 * k, .0085 * k, .06, .35, PI / 8));
  if (T >= 4) put(s, 'metal', lotus([cx, cy, z + .0052], 5, .0100, .0040, .75, .5));
  put(s, 'metal', X(ring(.0070 * k, .0013, 28), { p: [cx, cy, z + .0052] })); put(s, 'gem', X(bead([0, 0, 0], .0064 * k, 16), { p: [cx, cy, z + .0064], s: [1, 1, .75] }));
  // 指鏈：指環 → 蓮心 → 腕釧
  for (const n of F4) { const q = seg(n, 1), j = HAND[n].j[0], a = fp(q, .36, q.r0 + .0030).toArray(), mx = (cx + j[0]) / 2; put(s, 'metal', chain([[cx, cy + .008, z + .004], [mx, .047, backZ(mx, .047, .0050) + .0022], [j[0], j[1], j[2] + .0096], a], .00095)); }
  for (const m of [1, -1]) put(s, 'metal', chain([[cx + m * .006, cy - .004, z + .004], [cx + m * .016, .012, backZ(cx + m * .016, .012, .0052) + .0016], [cx + m * .019, -.004, .0285]], .0010));
  { const q = seg('thumb', 2); put(s, 'metal', chain([[cx + .007, cy, z + .004], [.024, .026, backZ(.024, .026, .0050) + .0026], fp(q, .4, q.r0 + .0030).toArray()], .00095)); }
  // 護甲套
  for (const n of T >= 3 ? ['ring', 'pinky', 'index', 'thumb'] : ['ring', 'pinky']) { const q = seg(n, 3); lame(s, 'metal', n, 3, { off: .0019, t0: .06, t1: .96, arc: 1.7, point: .2 }); put(s, 'blade', talon(fp(q, .72, q.r1 + .0014), q.d, q.u, .016 + .006 * T, .0030, .18, .7), q.bone); }
  if (T >= 3) {
    // 披帛：由腕側飄起的兩道靈紗
    for (const m of [1, -1]) {
      const path = [[.026, -.022, -.004], [.056, -.040, .004], [.078, -.004, -.014], [.062, .052, -.026], [.074, .100, -.016], [.060, .140 + .012 * (T - 3), -.006]].map(([x, y, z]) => [m * x * (m > 0 ? .80 : 1), y, z]);
      put(s, 'crystal', kit.ribbon(path, (t) => [1, -.3 * m, .5 * Math.sin(t * 5)], (t) => .0105 * Math.sin(PI * lerp(.05, .93, t)) + .0008, { segs: 36, nu: 3, thickness: .0008 }), 'hand', { p: [0, 0, 0], bob: .006, ph: m, rock: .05 * m });
      put(s, 'glow', kit.tube(path, (t) => .0009 * Math.sin(PI * lerp(.03, .97, t)), { segs: 36, radial: 4 }), 'hand', { p: [0, 0, 0], bob: .006, ph: m, rock: .05 * m });
    }
  }
  // 浮花
  if (T >= 2) {
    const n = at(T, 0, 0, 3, 6, 10), r = kit.rng(7);
    for (let i = 0; i < n; i++) { const g = bloom(petal([0, -.0085, 0], 0, .017 + .004 * r(), .0062, -.25, .75)); put(s, i % 3 === 2 ? 'crystal' : 'blade', g, 'hand', { p: [0, -.01 + (i / n) * .145 + .012 * r(), 0], orbit: [.047 + .012 * r() + .003 * T, i * 2.4, .45 + .2 * r()], bob: .008, ph: i }); }
  }
  if (T >= 4) {
    // 背後蓮輪
    const c = [cx, .040, -.052], an = { p: c, spin3: [0, 0, .25] }, at0 = (a, d, h = 0) => [Math.sin(a) * d, Math.cos(a) * d, h];
    put(s, 'crystal', merge(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI; return petal(at0(a, .044), a, .058, .0150, .02, .18, .0008); })), 'hand', an);
    put(s, 'blade', merge(Array.from({ length: 10 }, (_, i) => { const a = (i + .5) / 10 * 2 * PI; return bloom(petal(at0(a, .056, .002), a, .030, .0078, .05, .3)); })), 'hand', an);
    put(s, 'metal', merge([ring(.050, .0014, 64, 5), ...Array.from({ length: 20 }, (_, i) => bead(at0(i / 20 * 2 * PI, .050), i % 2 ? .0026 : .0040, 8))]), 'hand', an);
    put(s, 'glow', ring(.090, .0009, 96, 4), 'hand', { p: c, spin3: [0, 0, -.4] });
    put(s, 'gem', merge(Array.from({ length: 10 }, (_, i) => bead(at0((i + .5) / 10 * 2 * PI, .100), .0040, 10))), 'hand', { p: c, spin3: [0, 0, -.4] });
    put(s, 'gem', oct([0, 0, 0], .0065, [.8, 1.8, .8]), 'hand', { p: [cx, .176, .002], bob: .007, spin: 1.3 });
  }
  return finish(s, at(T, 0, 0, .148, .156, .175), .032 + .002 * T);
}

export const WEAPONS = {
  jingang: { cat: 'quan', name: '金剛', kind: '金剛拳套', steps: ['皮繩纏手、鐵指扣', '銅甲指錘、護臂', '手背金剛杵、蓮葉護臂', '護翼、浮空雙杵', '背輪常轉、念珠護腕'], fxScale: 0.22, surf: 0, pic: 'M9 72L13 53L10 42L10 28L12 17L15 27L18 14L21 26L24 14L27 27L30 18L32 29V42L27 53L31 72ZM13 53H27M11 64H29M26 40A6 6 0 1 1 14 40A6 6 0 1 1 26 40M20 30V50M10 40H30', design: jingang },
  hupo: { cat: 'quan', name: '虎魄', kind: '虎魄爪', steps: ['皮掌鐵爪', '銅甲爪痕、獸毛', '虎首護手、琥珀睛', '指根背爪、浮空獠牙', '爪影成輪、虎魄懸空'], fxScale: 0.22, surf: 0, pic: 'M13 70L13 50L10 40L12 34M28 70L27 50L31 40L30 34M12 34Q8 20 14 8Q13 20 17 30Q16 14 22 4Q20 18 23 29Q25 14 32 8Q27 20 30 34M10 42L4 36M16 46L20 52L25 46M13 56H27', design: hupo },
  tiancan: { cat: 'quan', name: '天蠶', kind: '天蠶靈手', steps: ['素麻纏手半指', '素絲全套、含苞蓮', '指鏈盛蓮、浮花', '重瓣蓮、披帛靈甲', '蓮輪映背、落英成陣'], fxScale: 0.22, surf: 1, pic: 'M15 72L15 54L11 44L9 32Q11 29 13 33L15 41L14 16Q16 13 18 16L18 34L19 11Q21 8 23 11L23 34L25 15Q27 12 28 16L27 37L30 24Q33 22 32 27L29 46L26 54L26 72M15 57H26M21 38Q17 43 21 49Q25 43 21 38M21 49Q15 49 14 43M21 49Q27 49 28 43', design: tiancan },
};
