// 拳套三式：金剛拳套（疊甲重拳）、虎魄爪（獸爪皮甲）、天蠶靈手（絲手衣、銀花絲）。只做左手，右手由 arsenal.js 鏡射。
// 座標：原點＝手腕，+Y 指尖，+Z 手背，+X 拇指側。掌形 SDF 與指骨取自 parts/arms.js（換到拳套座標），一切零件都貼著手做，不穿模。
// 構造由裡到外：皮／絲手衣（掌殼＋逐節指套）→ 手背襯墊 → 甲片（指節圓蓋藏在前一節甲片底下，彎指時才滑出來，和真的疊甲一樣）→ 鉚釘、扣帶、雕件。
import { GX, kit, start, IRON, pal, at } from './forge.js';
import * as K from './craft.js';

const PI = Math.PI, TAU = PI * 2, { lerp, clamp, smooth } = kit, V3 = GX.Vector3, J = K.fin, hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c), X = K.xf, arr = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* ── 手的形狀 ── */
export const HAND = {
  thumb: { j: [[.018, .013, -.0065], [.037, .033, -.017], [.049, .0515, -.0275], [.0555, .0665, -.036]], r: [.0092, .0062, .0050, .0028], up: [.62, .25, .75] },
  index: { j: [[.023, .059, .0005], [.025, .0885, .0022], [.0256, .1085, -.0002], [.0256, .1235, -.0045]], r: [.0060, .0047, .0040, .0024] },
  middle: { j: [[.0094, .062, .002], [.0096, .095, .0022], [.010, .1175, -.0018], [.0102, .1345, -.0075]], r: [.0061, .0048, .0041, .0025] },
  ring: { j: [[-.0036, .0585, -.0002], [-.0056, .089, -.0025], [-.006, .1095, -.0075], [-.0058, .125, -.0135]], r: [.0059, .0046, .0039, .0024] },
  pinky: { j: [[-.0148, .0515, -.0045], [-.0192, .0745, -.008], [-.0206, .0895, -.0125], [-.0208, .102, -.0175]], r: [.0052, .0040, .0034, .0021] },
};
const FN = Object.keys(HAND), F4 = FN.slice(1), segs = (n) => (n === 'thumb' ? [2, 3] : [1, 2, 3]);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
/** 漸變膠囊：先把常數攤平，雕掌殼要呼叫幾萬次 */
const caps = (a, b, ra, rb) => { const [ax, ay, az] = a, bx = b[0] - ax, by = b[1] - ay, bz = b[2] - az, q = 1 / (bx * bx + by * by + bz * bz), dr = rb - ra; return (x, y, z) => { x -= ax; y -= ay; z -= az; let t = (x * bx + y * by + z * bz) * q; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = x - bx * t, v = y - by * t, w = z - bz * t; return Math.sqrt(u * u + v * v + w * w) - ra - dr * t; }; };
const MC = [['index', .0105, .0095], ['middle', .0035, .0100], ['ring', -.0035, .0096], ['pinky', -.0095, .0088]].map(([n, cx, r]) => { const f = HAND[n]; return caps([cx, .012, -.0005], [f.j[0][0], f.j[0][1] - .001, f.j[0][2] - .0014], r, f.r[0] + .0012); });
const TH = [caps([.014, .008, -.006], [.0345, .033, -.016], .0105, .0068), caps([.0295, .030, -.010], [.0225, .049, -.0035], .0042, .0046)];
const KB = F4.map((n) => { const f = HAND[n], a = f.j[0], b = f.j[1]; return caps(a, a.map((v, i) => lerp(v, b[i], .3)), f.r[0], f.r[0] * .96); });
function palm(x, y, z) {
  const yy = clamp(y, -.06, .015), w = smooth(-.060, .022, y), k = hyp((z - lerp(.0020, -.0005, w)) / lerp(.0222, .0128, w), x / lerp(.0232, .0200, w)), e = (k - 1) * .015; let d = hyp(Math.max(e, 0), y - yy) + Math.min(e, 0);
  for (const f of MC) d = smin(d, f(x, y, z), .015); return smin(smin(d, TH[0](x, y, z), .013), TH[1](x, y, z), .012);
}
/** 掌＋各指根（指節處皮膚隆起，殼要一起包住） */
export function palmG(x, y, z) { const d = palm(x, y, z); if (y < .040) return d; let m = d; for (const f of KB) m = Math.min(m, smin(d, f(x, y, z), .0055)); return m; }
/** 手衣的外皮：腕側加厚蓋過衣服護腕，虎口隨拇指鼓動也多留一點；手背再墊起一片，蓋住衣服護腕伸到手背的金滾邊 */
const skinD = (x, y, z) => palmG(x, y, z) - lerp(.0046, 0, smooth(.024, .046, y)) - .0017 * smooth(.008, .024, x) * smooth(.008, .022, y) * smooth(.052, .040, y) - .0040 * smooth(-.001, .007, z) * smooth(.047, .030, y) * smooth(.026, .012, Math.abs(x - .003));

/* ── 掌面座標：繞著手掌的角度 a（0 手背、+90° 拇指側、180° 掌心）與高度 y。raw 貼皮（纏帶、皮帶），smo 先脹後抹平（硬甲片不該跟著每根骨頭起伏） ── */
const CX = .003, CZ = -.003, NA = 48, NY = 27, Y0 = -.012, DY = .003; let skins = null;
function skin() {
  if (skins) return skins; const R = new Float32Array(NA * NY), W = (i) => (i % NA + NA) % NA, yk = (j) => clamp(j, 0, NY - 1);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = i / NA * TAU, s = Math.sin(a), c = Math.cos(a), y = Y0 + j * DY; let r = j && R[(j - 1) * NA + i] + .008 || .055; for (let q = 0; q < 40; q++) { const d = skinD(CX + s * r, y, CZ + c * r); if (d < 1.5e-4) break; r -= Math.max(d * .92, 1.5e-4); if (r < .004) break; } R[j * NA + i] = r; }
  const S = new Float32Array(NA * NY), Q = new Float32Array(NA * NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { let m = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) m = Math.max(m, R[yk(j + b) * NA + W(i + a)] - (a && b ? .0006 : 0)); S[j * NA + i] = m; }
  for (let p = 0; p < 3; p++) { for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { let m = 0, w = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const k = (a ? 1 : 2) * (b ? 1 : 2); m += S[yk(j + b) * NA + W(i + a)] * k; w += k; } Q[j * NA + i] = m / w; } S.set(Q); }
  const make = (G) => { const r = (a, y) => { const u = a / TAU * NA, v = clamp((y - Y0) / DY, 0, NY - 1.001), i = Math.floor(u), j = v | 0, f = u - i, g = v - j, w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6], h = [(1 - g) ** 3 / 6, (3 * g ** 3 - 6 * g * g + 4) / 6, (-3 * g ** 3 + 3 * g * g + 3 * g + 1) / 6, g ** 3 / 6]; let s = 0; for (let b = 0; b < 4; b++) { const o = yk(j + b - 1) * NA; s += h[b] * (w[0] * G[o + W(i - 1)] + w[1] * G[o + W(i)] + w[2] * G[o + W(i + 1)] + w[3] * G[o + W(i + 2)]); } return s; }; // 三次樣條取樣：曲面連續，甲片的反光才不會碎
    return (a, y, off = 0) => { const p = (a, y) => { const q = r(a, y); return [CX + Math.sin(a) * q, y, CZ + Math.cos(a) * q]; }, m = p(a, y), u0 = p(a - .02, y), u1 = p(a + .02, y), v0 = p(a, y - 5e-4), v1 = p(a, y + 5e-4), ux = u1[0] - u0[0], uz = u1[2] - u0[2], vx = v1[0] - v0[0], vy = v1[1] - v0[1], vz = v1[2] - v0[2]; let nx = -uz * vy, ny = uz * vx - ux * vz, nz = ux * vy; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; return [m[0] + nx * off, m[1] + ny * off, m[2] + nz * off, nx, ny, nz]; }; };
  return skins = { raw: make(R), smo: make(S) };
}
/** 以手背平面座標 x、y 取點 */
const xa = (f, x, y) => { let a = Math.atan2(x - CX, .013); for (let i = 0; i < 4; i++) { const p = f(a, y); a += (x - p[0]) / Math.max(.008, hyp(p[0] - CX, p[2] - CZ) * Math.max(.35, Math.cos(a))); a = clamp(a, -1.5, 1.5); } return a; };
const wrap = (a, y, off) => skin().raw(a, y, off), plateAt = (a, y, off) => skin().smo(a, y, off), back = (x, y, off) => { const f = skin().smo; return f(xa(f, x, y), y, off); };
/** 前臂（含衣服護腕）截面：[y, 中心 z, 半寬 x, 半高 z] */
const ARM = [[-.13, .0058, .0315, .0318], [-.115, .0060, .0312, .0314], [-.06, .0030, .0276, .0272], [-.025, .0010, .0262, .0258], [0, 0, .0246, .0238], [.02, 0, .0240, .0225]];
const arm = (y) => { let i = 0; while (i < ARM.length - 2 && y > ARM[i + 1][0]) i++; const a = ARM[i], b = ARM[i + 1], t = clamp((y - a[0]) / (b[0] - a[0])); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]; };
const armPt = (a, y, e) => { const [zc, rx, rz] = arm(y), s = Math.sin(a), c = Math.cos(a); return [s * (rx + e), y, zc + c * (rz + e), s, 0, c]; };

/* ── 零件工法 ── */
/** 掛件：可指定指骨 */
const put = (s, geo, bone, anim, mat = 'fit') => { for (const g of [geo].flat(9)) if (g) s.parts.push({ mat, geo: g, bone, anim }); };
/** 格點成面：P[j][i]=[x,y,z]，法線由鄰格求得。o：closed 首尾行相接、U/V 公尺座標、ao/wear/glow(j,i)、hw(j) 半寬（給刃身刻紋：uv.x 改 -1..1） */
function net(P, f, { closed = false, U, V, ao, wear, zone, hw } = {}) {
  const R = P.length, C = P[0].length, n = R * C, p = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), ab = new Float32Array(n * 2), bk = new Float32Array(n * 4), idx = [];
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const k = j * C + i, q = P[j][i]; p[k * 3] = q[0]; p[k * 3 + 1] = q[1]; p[k * 3 + 2] = q[2]; let l = 0, nx, ny, nz;
    for (let t = 0; t < 3 && l < 1e-13; t++) { const jj = clamp(t ? (j < R / 2 ? j + t : j - t) : j, 0, R - 1), a = P[jj][closed ? (i + C - 2) % (C - 1) : Math.max(0, i - 1)], b = P[jj][closed ? (i % (C - 1)) + 1 : Math.min(C - 1, i + 1)], c = P[Math.max(0, jj - 1)][i], d = P[Math.min(R - 1, jj + 1)][i], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = hyp(nx, ny, nz); }
    l = l || 1; N[k * 3] = nx / l; N[k * 3 + 1] = ny / l; N[k * 3 + 2] = nz / l; const W = hw ? hw(j) : 0; uv[k * 2] = hw ? i / (C - 1) * 2 - 1 : U ? U(j, i) : i * .002; uv[k * 2 + 1] = V ? V(j, i) : j * .002; if (hw) ab[k * 2] = W;
    bk[k * 4] = ao ? clamp(ao(j, i)) : 1; bk[k * 4 + 1] = wear ? clamp(wear(j, i)) : 0; bk[k * 4 + 2] = zone ? zone(j, i) : 0;
  }
  const tri = (a, b, c) => { const A = a * 3, B = b * 3, D = c * 3, ux = p[B] - p[A], uy = p[B + 1] - p[A + 1], uz = p[B + 2] - p[A + 2], vx = p[D] - p[A], vy = p[D + 1] - p[A + 1], vz = p[D + 2] - p[A + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; if (x * x + y * y + z * z > 1e-20) idx.push(a, b, c); };
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) { const a = j * C + i; tri(a, a + 1, a + C + 1); tri(a, a + C + 1, a + C); }
  const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.BufferAttribute(p, 3)); g.setAttribute('normal', new GX.BufferAttribute(N, 3)); g.setAttribute('uv', new GX.BufferAttribute(uv, 2)); g.setAttribute('aB', new GX.BufferAttribute(ab, 2)); g.setAttribute('aBake', new GX.BufferAttribute(bk, 4)); g.setIndex(idx); return K.paint(g, f);
}
const dist = (a, b) => hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** 片料（皮片、甲片）：on(u,v)→點，u×v 朝外。thick 厚度，邊緣圓倒並磨亮；h(u,v) 起伏（凸花、襯墊），凹處自動積垢；zone 有值時帶五行刻紋。
 *  回傳的幾何多一個 at(u,v)→[x,y,z,nx,ny,nz]（外表面），給縫線、鉚釘、嵌絲用 */
function sheet(on, nu, nv, { fin: f = 'leather', thick = .0014, closed = false, h = null, zone = null, dirt = 1, lip = true } = {}) {
  const L = (g) => { let s = 0, a = g(0); for (let i = 1; i <= 8; i++) { const b = g(i / 8); s += dist(a, b); a = b; } return s || 1e-3; }, Lu = L((t) => on(t, .5)), Lv = L((t) => on(.5, t)), cut = (n, l, c) => { const b = Math.min(.12, thick * .8 / l); return c || !lip ? arr(n + 1, (i) => i / n) : [0, b, ...arr(n - 3, (i) => lerp(b * 2.4, 1 - b * 2.4, i / (n - 4))), 1 - b, 1]; };
  const Us = cut(nu, Lu, closed), Vs = cut(nv, Lv), B = Vs.map((v) => Us.map((u) => on(u, v))), C = Us.length, R = Vs.length, wid = B.map((r) => { let s = 0; for (let i = 1; i < C; i++) s += dist(r[i - 1], r[i]); return Math.max(s, 1e-4); }), H = [], O = [];
  for (let j = 0; j < R; j++) { H.push([]); O.push([]); for (let i = 0; i < C; i++) {
    const q = B[j][i], w = closed ? (i + C - 2) % (C - 1) : Math.max(0, i - 1), e = closed ? (i % (C - 1)) + 1 : Math.min(C - 1, i + 1); let nx = 0, ny = 0, nz = 0, l = 0; for (let t = 0; t < 3 && l < 1e-13; t++) { const J2 = clamp(j < R / 2 ? j + t : j - t, 0, R - 1), a = B[J2][w], b = B[J2][e], c = B[Math.max(0, J2 - 1)][i], d = B[Math.min(R - 1, J2 + 1)][i], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; l = hyp(nx, ny, nz); } l = l || 1;
    const u = Us[i], v = Vs[j], du = closed ? 9 : Math.min(u, 1 - u) * wid[j], dv = lip ? Math.min(v, 1 - v) * Lv : 9, k = Math.min(1, Math.min(du, dv) / (thick * .8)), z = thick * Math.sqrt(k * (2 - k)) + (h ? h(u, v) * smooth(0, .0022, Math.min(du, dv)) : 0); H[j].push(z); O[j].push([q[0] + nx / l * z, q[1] + ny / l * z, q[2] + nz / l * z]); } }
  const lap = (j, i) => { if (!h || j < 2 || j > R - 3) return 0; const w = closed ? (i + C - 2) % (C - 1) : i - 1, e = closed ? (i % (C - 1)) + 1 : i + 1; if (w < 1 && !closed || e > C - 2 && !closed) return 0; return ((H[j][w] + H[j][e]) / 2 - H[j][i]) / (Lu / nu) + ((H[j - 1][i] + H[j + 1][i]) / 2 - H[j][i]) / (Lv / nv); }, rim = (j, i) => lip && ((j === 1 || j === R - 2) || (!closed && (i === 1 || i === C - 2)));
  const g = net(O, f, { closed, U: (j, i) => Us[i] * Lu, V: (j, i) => (zone ? O[j][i][1] : Vs[j] * Lv), hw: zone && ((j) => wid[j] / 2), zone: zone && ((j, i) => zone(Us[i] * 2 - 1, Vs[j])), ao: (j, i) => (rim(j, i) ? 1 : 1 - Math.max(0, lap(j, i)) * 2.6 * dirt) * (lip && (j === 0 || j === R - 1) ? .6 : 1), wear: (j, i) => (rim(j, i) ? .8 : Math.min(.55, Math.max(0, -lap(j, i)) * 1.6)) });
  const N = g.attributes.normal.array, find = (S, t) => { let i = 0; while (i < S.length - 2 && t > S[i + 1]) i++; return [i, clamp((t - S[i]) / (S[i + 1] - S[i]))]; };
  g.at = (u, v) => { const [i, a] = find(Us, closed ? u - Math.floor(u) : u), [j, b] = find(Vs, v), o = [0, 0, 0, 0, 0, 0]; for (const [x, y, w] of [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]]) { const p = O[y][x], k = (y * C + x) * 3; for (let q = 0; q < 3; q++) { o[q] += p[q] * w; o[q + 3] += N[k + q] * w; } } const l = hyp(o[3], o[4], o[5]) || 1; o[3] /= l; o[4] /= l; o[5] /= l; return o; };
  g.Lu = Lu; g.Lv = Lv; return g;
}
const lift = (p, h) => [p[0] + p[3] * h, p[1] + p[4] * h, p[2] + p[5] * h, p[3], p[4], p[5]];
/** 沿片料邊緣車線；side 用 l r t b 挑邊 */
const sew = (g, side = 'lrtb', { inset = .0028, step = .0040, r = .00048, fin: f = 'twine' } = {}) => { const a = inset / g.Lu, b = inset / g.Lv, P = { l: (t) => [a, lerp(b, 1 - b, t)], r: (t) => [1 - a, lerp(b, 1 - b, t)], b: (t) => [lerp(a, 1 - a, t), b], t: (t) => [lerp(a, 1 - a, t), 1 - b] }; return [...side].map((k) => K.stitches(arr(17, (i) => g.at(...P[k](i / 16))), { step, r, fin: f })); };
/** 沿任意點列 [x,y,z,nx,ny,nz] 鋪一條扁帶（皮條、布條、滾邊）；w 全寬、t 厚，皆可為 fn(0..1) */
function tape(C, w, t, { fin: f = 'leather', round = false, dark = .45, wear = .5, closed = false } = {}) {
  const S = round ? [[-1, 0], [-.72, .70], [0, 1], [.72, .70], [1, 0]] : [[-1, 0], [-.90, .85], [0, 1], [.90, .85], [1, 0]], n = C.length, W = typeof w === 'function' ? w : () => w, H = typeof t === 'function' ? t : () => t, len = [0]; for (let i = 1; i < n; i++) len.push(len[i - 1] + dist(C[i - 1], C[i]));
  const P = C.map((p, i) => { const a = C[i ? i - 1 : closed ? n - 2 : 0], b = C[i < n - 1 ? i + 1 : closed ? 1 : i], tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; let bx = ty * p[5] - tz * p[4], by = tz * p[3] - tx * p[5], bz = tx * p[4] - ty * p[3]; const l = hyp(bx, by, bz) || 1, k = i / (n - 1), ww = W(k) / 2 / l, h = H(k); bx *= ww; by *= ww; bz *= ww; return S.map(([x, z]) => [p[0] + bx * x + p[3] * z * h, p[1] + by * x + p[4] * z * h, p[2] + bz * x + p[5] * z * h]); });
  return net(P, f, { U: (j, i) => S[i][0] * W(j / (n - 1)) / 2, V: (j) => len[j], ao: (j, i) => (i % 4 ? 1 : dark), wear: (j, i) => (i === 1 || i === 3 ? wear : 0) });
}
/** 圓條：麻繩、鐵絲、銀花絲 */
const wire = (pts, r, { seg = pts.length * 3, rad = 4, fin: f = 'silver', wear = .35, closed = false } = {}) => K.sweep(pts.map((p) => p.slice(0, 3)), r, { seg, rad, fin: f, wear, closed, cap: false });
/** 鉚釘：圓頂小釘，釘緣壓暗。省面數，一件要用幾十顆 */
function stud(p, r = .0016, f = 'brass', h = r * .62, sg = 7) { const n = new V3(p[3], p[4], p[5]), a = new V3(1, 0, 0); if (Math.abs(n.x) > .8) a.set(0, 1, 0); a.cross(n).normalize(); const b = n.clone().cross(a), row = [[1.05, -.25], [1, .30], [.66, .82], [0, 1]]; return net(row.map(([q, z]) => arr(sg + 1, (i) => { const c = Math.cos(i / sg * TAU) * r * q, s = Math.sin(i / sg * TAU) * r * q, k = z * h; return [p[0] + a.x * c + b.x * s + n.x * k, p[1] + a.y * c + b.y * s + n.y * k, p[2] + a.z * c + b.z * s + n.z * k]; })), f, { closed: true, ao: (j) => (j ? 1 : .35), wear: (j) => (j > 1 ? .6 : .2) }); }
/** 小圓珠 */
const pearl = (r, f, sg = 9, rows = 7) => net(arr(rows + 1, (j) => { const a = (j / rows - .5) * PI, c = Math.cos(a) * r, y = Math.sin(a) * r; return arr(sg + 1, (i) => [Math.sin(i / sg * TAU) * c, y, Math.cos(i / sg * TAU) * c]); }), f, { closed: true });
/** 繞 Y 軸車件（省面版，小零件用；大件用 K.loft 才有硬稜倒角） */
const turn = (prof, sg, f) => net(prof.map(([r, y]) => arr(sg + 1, (i) => [Math.sin(i / sg * TAU) * r, y, Math.cos(i / sg * TAU) * r])), f, { closed: true, wear: (j) => (j && j < prof.length - 1 && prof[j][0] >= prof[j - 1][0] && prof[j][0] >= prof[j + 1][0] ? .7 : 0), ao: (j) => (j && j < prof.length - 1 && prof[j][0] < prof[j - 1][0] && prof[j][0] <= prof[j + 1][0] ? .6 : 1) });
/** 把從原點朝 +Z 的零件貼到曲面點 p，up 為零件 +Y 的朝向 */
const stick = (g, p, up = [0, 1, 0], s = 1, h = 0) => { const z = new V3(p[3], p[4], p[5]), x = new V3(...up).cross(z).normalize(), y = z.clone().cross(x), q = new GX.Quaternion().setFromRotationMatrix(new GX.Matrix4().makeBasis(x, y, z)); return X(g, { q, s, p: [p[0] + p[3] * h, p[1] + p[4] * h, p[2] + p[5] * h] }); };
/** 沿 d 方向立起的車件（原本朝 +Y） */
const aim = (g, p, d, s = 1) => X(g, { q: new GX.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(...d).normalize()), p, s });

/* ── 手衣 ── */
const shells = new Map();
/** 掌殼：雕一次，各階、各式共用形狀，只換料 */
function palmShell(s, f, { off = .0010, y0 = -.006, y1 = .0670, cell = .0034, h = 0 } = {}) { const key = [off, y0, y1, cell].join(); let g = shells.get(key); if (!g) shells.set(key, g = K.carve((x, y, z) => Math.max(skinD(x, y, z) - off, y0 - y, y - y1), { b: [[-.036, y0 - .008, -.036], [.052, y1 + .008, .034]], cell, dirt: .8 })); put(s, K.paint(g.clone(), f)); }
/** 指節座標 */
function seg(n, i) { const f = HAND[n], a = new V3(...f.j[i - 1]), b = new V3(...f.j[i]), d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const u = new V3(...(f.up || [0, 0, 1])); u.addScaledVector(d, -u.dot(d)).normalize(); const sd = new V3().crossVectors(d, u); return { n, i, a, b, d, u, s: sd, L, r0: f.r[i - 1], r1: f.r[i], bone: n + i }; }
/** 指節上的點：m 沿指節（公尺）、h 向指背、w 向側邊 */
const fq = (q, m, h = 0, w = 0) => { const { a, d, u, s } = q; return [a.x + d.x * m + u.x * h + s.x * w, a.y + d.y * m + u.y * h + s.y * w, a.z + d.z * m + u.z * h + s.z * w]; };
const fr = (q, t) => lerp(q.r0, q.r1, t);
/** 一節指套：兩端以關節為心收成球面，彎指時不露縫；關節旁有皮褶，指腹一側壓出橫紋。t1<1 為半指，收口翻一道厚邊 */
function digit(s, n, i, f, { off = .0012, t0 = 0, t1 = 1, sg = 10, crease = .00030, mid = 4, hem = null, bone, pad = .0004, caps = [1.45, 1.0, .5] } = {}) {
  const q = seg(n, i), A = t0 * q.L, B = t1 * q.L, rows = [], tip = i === 3 && t1 >= 1, r = (m) => fr(q, m / q.L) + off + pad * Math.sin(PI * clamp(m / q.L)); for (const e of caps) { const k = i > 1 ? 1 - .05 * smooth(0, .5, e) : 1; rows.push([A - Math.sin(e) * r(A) * k, Math.cos(e) * r(A) * k, 0]); } /* 前後兩節同心的球面略差一點，才不會互相爭面閃爍 */;
  const fold = i === 3 ? [0] : [0, 1]; for (const m of [0, .0011, .0022, .0034, .0048]) if (A + m < B - .003) rows.push([A + m, r(A + m), m === .0011 || m === .0034 ? -1 : 1]); for (let k = 1; k < mid; k++) rows.push([lerp(A + .0048, B - .0048, k / mid), 0, 0]); if (fold[1] && t1 >= 1) for (const m of [.0048, .0034, .0022, .0011, 0]) rows.push([B - m, 0, m === .0011 || m === .0034 ? -1 : 1]); else rows.push([B, 0, 0]);
  for (const o of rows) if (!o[1]) o[1] = r(o[0]); if (t1 >= 1) for (const e of tip ? [.45, .9, 1.25, 1.55] : [.5, 1.0]) rows.push(tip ? [B + Math.sin(e) * (r(B) + .0012), Math.cos(e) ** .55 * (r(B) + .0003), 0] : [B + Math.sin(e) * r(B), Math.cos(e) * r(B), 0]); /* 指尖比球面方一點，和真的指腹一樣 */
  put(s, net(rows.map(([m, R, k]) => arr(sg + 1, (j) => { const a = -j / sg * TAU, c = Math.cos(a), g = R + k * crease * (.75 - .55 * c); const w = i === 1 && n !== 'thumb' ? (c < 0 ? .0044 * Math.abs(Math.sin(2 * a)) : Math.max(.0031 * Math.abs(Math.sin(2 * a)), .0024 * c)) * (1 - smooth(.004, .0145, m - A)) * smooth(-.006, .001, m - A) : 0; return fq(q, m, c * (g + w), -Math.sin(a) * (g + w * .55)); })), f, { closed: true, U: (j, c) => c / sg * TAU * .006, V: (j) => rows[j][0], ao: (j) => (rows[j][2] < 0 ? .55 : 1), wear: (j) => (rows[j][2] > 0 ? .35 : 0) }), bone || q.bone);
  if (hem) put(s, wire(arr(9, (j) => { const a = j / 8 * TAU; return fq(q, B, Math.cos(a) * (r(B) + .0001), Math.sin(a) * (r(B) + .0001)); }), hem.r || .0009, { fin: hem.fin || f, seg: 12, rad: 5, wear: .5 }), q.bone);
}
const ringPts = (q, m, off, k = 12, squash = 1) => arr(k + 1, (j) => { const a = j / k * TAU, r = fr(q, m / q.L) + off, c = Math.cos(a), sn = Math.sin(a); return [...fq(q, m, c * r, sn * r * squash), ...new V3().addScaledVector(q.u, c).addScaledVector(q.s, sn).toArray()]; });
/** 指上的箍：扁帶一圈 */
const hoop = (s, n, i, t, f, { off = .0016, w = .0030, th = .0008, round = false } = {}) => { const q = seg(n, i); put(s, tape(ringPts(q, q.L * t, off, 12), w, th, { fin: f, round, closed: true }), q.bone); };
/** 整副手衣：掌殼、拇指根、逐節指套 */
function glove(s, f, { off = .0010, half = 0, cell, sg = 10, mid = 3, fin2 = f, hem, y1, crease } = {}) {
  palmShell(s, f, { off, cell, y1 }); digit(s, 'thumb', 1, f, { off: off + .0014, t0: .56, sg: sg + 2, mid: 2, crease: 0, caps: [.7] });
  put(s, net(arr(7, (j) => { const e = lerp(-.12, 1.15, j / 6), y = -Math.sin(e) * .0262, k = Math.cos(e); return arr(21, (i) => { const a = i / 20 * TAU; return [Math.sin(a) * .0262 * k, y, Math.cos(a) * .0254 * k]; }); }).reverse(), f, { closed: true, U: (j, i) => i / 20 * .16, V: (j) => -j * .005, ao: () => .8 }), 'hand'); // 腕部內襯是一塊以腕心為圓心的球面：手腕怎麼折都不離開袖口，不露皮肉
  const Q = F4.map((n) => seg(n, 1)), node = (q, o, rows, R, dz, dx) => net(rows.map(([m, k]) => arr(9, (j) => { const a = -j / 8 * TAU, c = Math.cos(a), p = fq(q, m * R, c * k * (R + (c > 0 ? dz : -.0010)), -Math.sin(a) * k * (R + dx)); return [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; })), f, { closed: true, U: (j, c) => c / 8 * TAU * .006, V: (j) => rows[j][0] * R });
  Q.forEach((q, i) => { put(s, node(q, [0, 0, 0], [[-.95, .4], [-.55, .84], [-.1, 1], [.45, .93], [.85, .74], [1.12, .45], [1.24, 0]], q.r0 + off, .0015, .0010), 'hand'); }); // 指根骨節：跟著手背不動，握拳時皮肉在這裡鼓出來，得有飽滿的節包住
  { const g = shells.get([off, -.006, .0670, cell || .0034].join()), P = g.attributes.position.array, N = g.attributes.normal.array, O = g.index.array, A = HAND.thumb.j[0], B = HAND.thumb.j[1], near = caps(A, B.map((v, k) => v + (v - A[k]) * .1), 0, 0), at2 = new Map(), I = [], keep = [], ok = (v) => P[v * 3 + 1] > .016 && near(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) < .0175; for (let k = 0; k < O.length; k += 3) if (ok(O[k]) && ok(O[k + 1]) && ok(O[k + 2])) for (let c = 0; c < 3; c++) { const v = O[k + c]; if (!at2.has(v)) at2.set(v, keep.push(v) - 1); I.push(at2.get(v)); }
    const h = new GX.BufferGeometry(); for (const [k, q] of Object.entries(g.attributes)) h.setAttribute(k, new GX.BufferAttribute(Float32Array.from(keep.flatMap((v) => arr(q.itemSize, (c) => q.array[v * q.itemSize + c] - (k === 'position' ? N[v * 3 + c] * (.0002 + .0020 * smooth(.0145, .0175, near(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]))) : 0)))), q.itemSize)); h.setIndex(I); put(s, K.paint(h, f), 'thumb1'); } // 拇指根這一塊掌殼再抄一份跟著拇指走：拇指往掌心收時，魚際的皮肉不會從殼裡鑽出來
  for (const n of FN) for (const i of half ? segs(n).slice(0, 1) : segs(n)) digit(s, n, i, i === 3 ? fin2 : f, { off: off + (i === 1 ? .0002 : 0), t1: half ? (n === 'thumb' ? .55 : half) : 1, sg, mid: i === 1 ? mid + 1 : mid, hem, crease });
}
/** 手背三道縫褶（指骨之間），兩側各一排針腳 */
function points(s, f, thread, off = .0011) { for (const [x0, x1, y1] of [[.0095, .0160, .047], [.0025, .0032, .049], [-.0045, -.0092, .044]]) { const C = arr(9, (i) => { const t = i / 8, y = lerp(.014, y1, t); return wrap(xa(skin().raw, lerp(x0, x1, t), y), y, off - .0003); }); put(s, tape(C, (t) => .0024 * Math.sin(PI * lerp(.12, .92, t)), .0008, { fin: f, round: true })); put(s, K.stitches(C.map((p) => lift(p, .0007)), { step: .0034, r: .0004, fin: thread })); } }

/* ── 甲片 ── */
/** 指背甲：hw 半寬、h 離指面高度；point 前緣正中的尖、keel 中脊、q0/q1 沿指節的起訖比例 */
function fplate(s, n, i, f, { t0 = .06, t1 = .9, hw = .0066, h = .0024, th = .0010, keel = .0007, point = .10, arc = 1.22, nu = 8, nv = 7, flare = 0, zone = null, bump = null, bone } = {}) {
  const q = seg(n, i), k = q.r0 / .0060, w = Math.min(hw, hw * lerp(1, k, .9)), g = sheet((u, v) => { const x = u * 2 - 1, a = x * arc, r = fr(q, lerp(t0, t1, v)) + h + flare * v * v, W = w * lerp(1, .93, v), m = lerp(t0, t1, v) * q.L + point * q.L * (1 - Math.abs(x)) * (v * 1.4 - .4 * (1 - v)); return fq(q, m, Math.cos(a) * r + keel * Math.max(0, 1 - Math.abs(x) * 3.2), Math.sin(a) / Math.sin(arc) * W); }, nu, nv, { fin: f, thick: th, zone, h: bump }); put(s, g, bone || q.bone, undefined, zone ? 'blade' : 'fit'); return g;
}
/** 指節圓蓋：以轉軸為心的球面片，後半藏在前一節甲片底下 */
function cop(s, n, i, f, { h = .0018, hw = .0062, a0 = -1.35, a1 = .62, th = .0009, nu = 7, nv = 8, rib = 0 } = {}) { const q = seg(n, i), R = q.r0 + h, w = hw * lerp(1, q.r0 / .006, .85), g = sheet((u, v) => { const x = (u * 2 - 1) * 1.25, e = lerp(a0, a1, v), c = Math.cos(x) * R; return fq(q, Math.sin(e) * c, Math.cos(e) * c, Math.sin(x) / .949 * w); }, nu, nv, { fin: f, thick: th, h: rib ? (u, v) => rib * Math.exp(-(((v - .55) / .07) ** 2)) + rib * Math.exp(-(((v - .78) / .07) ** 2)) : null }); put(s, g, q.bone); return g; }
/** 手背甲片：lo/hi(x) 為下、上緣（x −1..1），hw(v) 半寬；貼著抹平的掌面 */
function backPlate(on, { hw, cx = () => CX, off, dome = 0, tuck = 0, nu = 16, nv = 12, ...o }) { return sheet((u, v) => { const x = u * 2 - 1, y = lerp(on[0](x), on[1](x), v), p = back(cx(v) + x * hw(v), y, off + dome * (1 - x * x) - tuck * (1 - smooth(0, .22, v))); return p; }, nu, nv, o); }
/** 指根連線（手背座標 x → y） */
const KN = [[-.026, .044], [-.0148, .0515], [-.0036, .0585], [.0094, .062], [.023, .059], [.034, .053]], knuckle = (x) => { let i = 0; while (i < KN.length - 2 && x > KN[i + 1][0]) i++; const [a, b] = [KN[i], KN[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

/* ── 腕臂 ── */
/** 護臂筒或護臂片：a0..a1 角度（預設整圈），lo/hi(a) 花口，ex(v,a) 離臂距離 */
function cuff(s, f, y0, y1, ex, { a0 = -PI, a1 = PI, lo = null, hi = null, nu = 28, nv = 8, bone = 'forearm', ...o } = {}) { const E = typeof ex === 'function' ? ex : () => ex, g = sheet((u, v) => { const a = lerp(a0, a1, u), y = lerp(y0 + (lo ? lo(a) : 0), y1 + (hi ? hi(a) : 0), v); return armPt(a, y, E(v, a)); }, nu, nv, { fin: f, closed: a1 - a0 > 6.28, ...o }); put(s, g, bone, undefined, o.zone ? 'blade' : 'fit'); return g; }
/** 繞臂一圈的帶、箍、繩；wob 微微起伏 */
const loop = (y, ex, k = 28, wob = 0) => arr(k + 1, (i) => armPt(-PI + i / k * TAU, y + wob * Math.sin(i / k * TAU * 2 + y * 900), typeof ex === 'function' ? ex(-PI + i / k * TAU) : ex));
/** 扣帶：皮帶繞臂一圈、掌側方扣、帶尾穿過皮環 */
function buckle(s, y, ex, { arc = null, w = .0085, f = 'leather', metal = 'brass', a = 2.35, bone = 'forearm', tail = .55 } = {}) {
  put(s, arc ? tape(arr(15, (i) => armPt(lerp(arc[0], arc[1], i / 14), y, ex + (arc[2] || 0) * Math.abs(i / 7 - 1) ** 3)), w, .0012, { fin: f }) : tape(loop(y, ex, 30), w, .0012, { fin: f, closed: true }), bone); const P = (da, dy, h) => armPt(a + da, y + dy, ex + h); // 皮帶本體
  put(s, tape(arr(8, (i) => P(.10 - i / 7 * tail, 0, .0013)), (t) => w * .96 * (t > .82 ? Math.sqrt(Math.max(.02, 1 - ((t - .82) / .18) ** 2)) : 1), .0011, { fin: f }), bone); const b = w / 2 + .0012, da = .115;
  put(s, wire([[-da, -b], [0, -b], [da, -b], [da, 0], [da, b], [0, b], [-da, b], [-da, 0]].map(([x, z]) => P(x, z, .0026)), .0010, { seg: 20, rad: 5, fin: metal, closed: true, wear: .6 }), bone); put(s, wire([P(da, 0, .0028), P(0, 0, .0034), P(-da * 1.15, 0, .0030)], .0007, { seg: 3, rad: 4, fin: metal, wear: .7 }), bone); // 扣框、扣針
  put(s, tape(arr(5, (i) => P(-.30, (i / 4 - .5) * (w + .0016), .0026)), .0036, .0008, { fin: f }), bone); for (const k of [-.20, -.42]) put(s, stud(P(k, 0, .0022), .0007, 'black', .0002, 5), bone); // 皮環、帶孔
}
const finish = (s, len, w) => { s.len = len; s.half = (y) => { const k = 1 - .85 * smooth(len * .42, len, y); return [-w * k, (w + .005) * k]; }; return s; };

/* ══ 一、金剛拳套：疊甲重拳。皮、鐵、銅，愈高階甲愈密、工愈精 ══ */
/** 纏帶：控制點 [角度°, y, 離面] 平滑後貼著手掌走 */
const lace = (pts, n, lay = .0052) => new GX.CatmullRomCurve3(pts.map(([a, y, o]) => new V3(a / 60, y * 20, (o || 0) * 100)), false, 'centripetal').getPoints(n).map((q) => { const a = q.x * PI / 3, c = Math.cos(a), y = q.y / 20, k = smooth(.15, .55, c); return k > .5 ? plateAt(a, y, q.z / 100 + lay * k) : wrap(a, y, q.z / 100 + .0012 + lay * k); });
/** 掌心加強皮：握拳受力處貼一塊反絨皮，四周車線 */
const palmPatch = (s, f, thread, o = {}) => { const g = sheet((u, v) => { const x = u * 2 - 1, a = lerp(4.34, 2.42, 1 - u) - .10 * x * (1 - v), y = lerp(.004 + .008 * x * x, .0455 - .006 * x * x, v); return wrap(a, y, .0011).slice(0, 3); }, 12, 9, { fin: f, thick: .0010, ...o }); put(s, [g, thread ? sew(g, 'lrtb', { fin: thread, step: .0045, inset: .0024 }) : null]); };
/** 手背襯墊：填棉皮墊，棉縫壓成菱格；同時蓋住衣服護腕的金滾邊 */
const pad = (s, f, thread, { y0 = -.004, y1 = -.010, hw = .0225, off = .0008, puff = .0012, quilt = 1, nu = 18, nv = 14, side = 'lrt' } = {}) => { const g = backPlate([() => y0, (x) => knuckle(CX + x * .022) + y1 - .002 * x * x], { hw: (v) => hw * (.94 + .10 * v), off, nu, nv, fin: f, thick: .0014, tuck: .0044, h: quilt ? (u, v) => { const a = (u * 3 + v * 3) % 1, b = (u * 3 - v * 3 + 3) % 1; return puff * Math.pow(Math.min(Math.sin(PI * a), Math.sin(PI * b)), .6); } : (u, v) => puff * Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7), }); put(s, [g, thread ? sew(g, side, { fin: thread }) : null]); return g; };
/** 金剛杵（沿 Y，置中，全長約 2L）：四股如爪合抱中股，腰間仰覆蓮 */
function vajra(L, w, f, { sg = 10, ps = 6 } = {}) {
  const out = [K.loft({ prof: [[0, -L * .50], [w * .34, -L * .47], [w * .58, -L * .42], [w * .34, -L * .36], [w * .50, -L * .28], [w * .72, -L * .20], [w * .34, -L * .14], [w * .40, -L * .10], [w * .62, 0], [w * .40, L * .10], [w * .34, L * .14], [w * .72, L * .20], [w * .50, L * .28], [w * .34, L * .36], [w * .58, L * .42], [w * .34, L * .47], [0, L * .50]], seg: sg, bevel: 0, fin: f })];
  for (const m of [1, -1]) { out.push(K.sweep([[0, m * L * .44, 0], [0, m * L * .72, 0], [0, m * L, 0]], (t) => w * (.24 * (1 - t) + .16 * Math.sin(PI * t)) + 1e-5, { seg: 4, rad: 5, fin: f, wear: .4, cap: false })); for (let k = 0; k < 4; k++) { const a = k * PI / 2, c = Math.cos(a), q = Math.sin(a), R = (r, y) => [c * r, m * y, q * r]; out.push(K.sweep([R(w * .2, L * .42), R(w * .92, L * .55), R(w * 1.0, L * .72), R(w * .55, L * .90), R(w * .10, L * .985)], (t) => w * .21 * (1 - .60 * t) + 1e-5, { seg: ps, rad: 4, fin: f, wear: .45, cap: false })); } }
  return K.join(out);
}
/** 蓮葉甲：繞護臂一圈、末端外翻的葉片，一片壓一片 */
const leaves = (s, n, y, ex, o, { a0 = -PI, a1 = PI, dir = -1, bone = 'forearm', out = .22 } = {}) => { const g = K.petal(o), full = a1 - a0 > 6.2; put(s, arr(n, (i) => { const a = lerp(a0, a1, full ? i / n : (i + .5) / n), p = armPt(a, y, ex + (i % 2) * .0009); return X(X(g, { r: [out, 0, dir < 0 ? PI : 0] }), { r: [0, a, 0], p: p.slice(0, 3) }); }), bone); };
const P_JG = [IRON, ...arr(4, () => pal(['#c89a5a', '#553418'], ['#e8c070', '#6c4010'], ['#5c3038', '#241616'], ['#8c3226', '#32100e']))];
function jingang(T) {
  const s = start(P_JG, T); if (T === 0) return jingang0(s);
  const hide = J('leather', { c: at(T, 0, '#4e3022', '#54201c', '#4a1a1a', '#5e1718'), r: .56 }), hide2 = J('leather', { c: at(T, 0, '#6d4a30', '#33201c', '#2b1b1b', '#33191a'), r: .60 }), yarn = J('twine', { c: at(T, 0, '#c2a26c', '#cfae72', '#dcb868', '#ecca7c') });
  const body = [0, J('bronze', { c: '#b88b52', p: .20, r: .34 }), J('steel', { c: '#a7adb3', p: .35, r: .27 }), J('steel', { c: '#5b6272', r: .25, p: .45 }), J('steel', { c: '#b2b5ba', r: .25, p: .45 })][T], trim = [0, J('oldgold', { c: '#b99255', r: .36 }), J('gilt', { c: '#d9ae5c', r: .28 }), J('gilt', { r: .24 }), J('gilt', { c: '#f2cc78', r: .21 })][T], dark = T > 1 ? J('shakudo', { c: at(T, 0, 0, '#46403f', '#3c2a30', '#7a1f20'), r: .32, ...(T > 3 && { m: .55 }) }) : J('black');
  const pinF = T > 1 ? trim : J('brass'), zn = (e) => (u) => .9 * smooth(e, e - .12, Math.abs(u));
  glove(s, hide, { sg: at(T, 0, 10, 9, 9, 8), mid: 2, cell: at(T, 0, .0034, .0036, .0038, .0045) }); palmPatch(s, J('suede', { c: at(T, 0, '#7d5a3c', '#5a3a30', '#4f3230', '#5c3a34') }), yarn); pad(s, hide2, yarn, { puff: .0008 });
  /* 指甲：每節一片背甲，關節處圓蓋藏在前一節甲底，邊上有釘 */
  const H = at(T, 0, .0014, .0017, .0019, .0021);
  for (const n of FN) {
    for (const i of segs(n)) { if (i === 3 && T === 1) { hoop(s, n, 3, .06, trim, { off: .0014, w: .0026, round: true }); continue; }
      cop(s, n, i, i === 1 ? (T > 2 ? body : dark) : T === 1 ? body : trim, { h: H + .0002, hw: i === 1 ? .0060 : .0064, a1: i === 3 ? .7 : .55, rib: T > 1 ? .0005 : 0, nu: 7, nv: 8 });
      const g = fplate(s, n, i, body, i === 3 ? { t0: .30, t1: 1.10, h: H + .0003, hw: .0060, arc: 1.32, point: .16, keel: .0005 } : { t0: i === 1 ? .22 : .20, t1: .88, h: H + .0010, hw: i === 1 ? .0060 : .0065, point: .15, keel: .0009, nv: 7, flare: .0004 });
      if (i < 3) { for (const u of [.10, .90]) put(s, stud(g.at(u, .22), .00105, pinF, .0006, 6), n + i); if (T > 1) put(s, K.strip(g.at, [[.12, .93], [.30, .82], [.5, .90], [.70, .82], [.88, .93]], { w: .00040, groove: .0003, fin: trim, smoothPath: false }), n + i); }
      else put(s, K.strip(g.at, [[.14, .16], [.5, .30], [.86, .16]], { w: .0004, groove: .0003, fin: trim, seg: 8 }), n + i);
    } }
  /* 掌背：腕側兩片橫甲向指根疊，主甲壓在最上，再壓指根的護節 */
  const HB = .0038, wid = (v) => lerp(.0195, .0250 + .0006 * T, v), kny = (x, d) => knuckle(CX + x * .0230) - d;
  if (T > 1) for (let i = 0; i < 2; i++) { const g = backPlate([(x) => -.004 + i * .009 + .003 * x * x, (x) => .012 + i * .009 + .002 * x * x], { hw: () => .0200 + .0014 * i, off: HB - .0008 + i * .0004, nu: 14, nv: 6, fin: body, thick: .0012 }); put(s, [g, [.06, .94].map((u) => stud(g.at(u, .40), .0013, pinF)), K.strip(g.at, arr(21, (k) => [.10 + k * .04, .30]), { w: .0004, groove: .0003, fin: trim, smoothPath: false })]); }
  const main = backPlate([(x) => (T > 1 ? .0135 : .0005) + .008 * x * x, (x) => kny(x, .0085) - .0016 * Math.cos(x * PI * 3.4)], { hw: (v) => wid(lerp(T > 1 ? .3 : 0, 1, v)), off: HB + (T > 1 ? .0006 : 0), dome: .0010, nu: 22, nv: 16, fin: body, thick: .0015, zone: zn(.84), h: (u, v) => { const x = (u * 2 - 1) * 24, d = Math.min(u, 1 - u) * 48, e = Math.min(v, 1 - v) * 40; return -.0007 * smooth(3.1, 4.3, Math.min(d, e)) + .0010 * Math.exp(-((x / 1.6) ** 2)) * smooth(4, 7, e); } }); put(s, main, undefined, undefined, 'blade'); // 起框沉底、正中一道脊
  put(s, [[.055, .10], [.945, .10], [.045, .88], [.955, .88]].map(([u, v]) => stud(main.at(u, v), .0017, pinF, .0011, 8)));
  const kg = backPlate([(x) => kny(x, .0115) + .002 * Math.cos(x * PI * 3.4), (x) => kny(x, .0005) + .0012 * Math.cos(x * PI * 3.6)], { hw: () => .0232, off: HB + .0020, nu: 20, nv: 7, fin: T === 1 ? trim : body, thick: .0016, h: (u) => .0010 * Math.pow(Math.abs(Math.cos((u * 4 - .5) * PI)), 1.5) }); put(s, kg); // 護節：四道隆起對著四個指根
  if (T > 1) put(s, tape(arr(21, (i) => lift(kg.at(.03 + i / 20 * .94, .16), -.0001)), .0018, .0009, { fin: trim, round: true }));
  F4.forEach((n, k) => { const j = HAND[n].j[0], p = back(j[0], j[1] - .0050, HB + .0040), d = [p[3] * .5, .30, .92], r = at(T, 0, .0054, .0052, .0054, .0056) * (n === 'pinky' ? .88 : 1); // 指錘：坐盤、頸、錘頭三段車成；高階換成四稜尖
    put(s, aim(T === 1 ? K.loft({ prof: [[r * 1.02, -.0014], [r * 1.02, .0007], [r * .74, .0014], [r * .70, .0024], [r * .94, .0036], [r * .90, .0052], [r * .45, .0066], [0, .0070]], seg: 12, bevel: .0003, fin: trim }) : K.join([K.loft({ prof: [[r, -.0014], [r, .0006], [r * .80, .0012]], seg: 12, bevel: .0002, fin: trim }), K.loft({ prof: [[r * .86, .0006], [r * .80, .0022], [r * .42, .0050 + .0010 * T], [0, .0082 + .0016 * T]], n: 3.4, seg: 8, bevel: .0003, fin: T > 2 ? trim : body })]), p.slice(0, 3), d)); });
  /* 護臂 */
  const y0 = at(T, 0, -.056, -.064, -.072, -.078), fl = at(T, 0, .004, .005, .007, .008), EX = (v) => .0040 + fl * (1 - v) * (1 - v), lin = cuff(s, hide2, T > 1 ? y0 + .014 : y0 - .002, T > 1 ? -.0015 : .004, (v) => (T > 1 ? .0030 + fl * .45 * (1 - v) ** 2 : EX(v) - .0008), { nu: 26, nv: 7, thick: .0014 });
  put(s, [K.stitches(arr(41, (i) => lin.at(i / 40, .93)), { step: .0050, fin: yarn }), T === 1 ? K.stitches(arr(41, (i) => lin.at(i / 40, .05)), { step: .0050, fin: yarn }) : null], 'forearm');
  put(s, T > 1 ? tape(arr(19, (i) => armPt(lerp(1.35, TAU - 1.35, i / 18), -.0005, .0040)), .0034, .0014, { fin: hide, round: true }) : tape(loop(.0040, .0052, 30), .0034, .0014, { fin: hide, round: true, closed: true }), 'forearm'); // 袖口滾邊
  if (T === 1) { for (let i = 0; i < 7; i++) { const a = (i - 3) * .56, g = cuff(s, body, y0 + .004, -.005, (v) => EX(v) + .0010, { a0: a - .235, a1: a + .235, nu: 6, nv: 8, thick: .0013, lo: (q) => -.004 * Math.cos((q - a) * 6), hi: (q) => .002 * Math.cos((q - a) * 6), h: (u) => .0009 * Math.exp(-(((u - .5) / .16) ** 2)) }); put(s, [.10, .90].map((v) => stud(g.at(.5, v), .0017, pinF, .0010)), 'forearm'); } // 銅條甲：一條條鉚在皮筒上
    for (const y of [-.017, y0 + .015]) buckle(s, y, (EX(clamp((y - y0) / -y0)) + .0032), { f: hide, metal: pinF, w: .0078 }); }
  else { const A = 2.05, v0 = y0 + .010, vam = cuff(s, body, v0, -.003, (v) => .0052 + fl * .72 * (1 - v) * (1 - v), { a0: -A, a1: A, nu: 26, nv: 14, thick: .0016, hi: (a) => .005 * Math.exp(-((a / .5) ** 2)), h: (u, v) => { const x = Math.abs(u - .5) * 2; return .0011 * Math.exp(-(((x - .30 - .10 * (1 - v)) / .045) ** 2)) + .0011 * Math.exp(-(((x - .70) / .05) ** 2)) - .0004 * smooth(.2, .1, x); } }); // 前臂甲：鍛出四道長稜，掌側開口用皮帶扣合
    const row = (v, f = trim, w = .0030, t = .0012) => put(s, tape(arr(33, (i) => lift(vam.at(.012 + i / 32 * .976, v), -.0002)), w, t, { fin: f, round: true }), 'forearm'); row(.06); row(.945); if (T > 2) row(.18, trim, .0014, .0007);
    if (T > 3) put(s, [1, -1].map((m) => { const g = sheet((u, v) => { const y = lerp(.24, .86, v), k = lerp(.5, 1, Math.sin(PI * lerp(.10, .90, v)) ** .5); return lift(vam.at(.5 + m * (.255 + (u - .5) * .115 * k * m), y), -.0006).slice(0, 3); }, 5, 9, { fin: J('lacquer', { c: '#8e1c1a', r: .16 }), thick: .0011 }), f = { w: .0005, groove: 0, fin: trim, lift: .0002, smoothPath: false }; return [g, K.strip(g.at, arr(25, (i) => { const v = i / 24; return [.5 + .20 * Math.sin(v * TAU * 1.5), lerp(.08, .92, v)]; }), f), tape(arr(29, (i) => { const a = i / 28 * TAU, c = Math.cos(a), q = Math.sin(a), k = Math.max(Math.abs(c), Math.abs(q)); return g.at(.5 + c / k * .49, .5 + q / k * .495); }), .0014, .0008, { fin: trim, round: true, closed: true })]; }), 'forearm'); // 兩側開光填硃漆，描金纏枝，鎏金圍框
    put(s, [.05, .95].flatMap((u) => [.24, .42, .60, .78].map((v) => stud(vam.at(u, v), .0014, pinF, .0009))), 'forearm'); put(s, [1, -1].map((m) => K.strip(vam.at, [[.5 + m * .06, .20], [.5 + m * .11, .40], [.5 + m * .04, .58], [.5 + m * .10, .74], [.5, .88]], { w: .0006, groove: .0005, glow: T > 2 ? .35 : .15, fin: trim, seg: 22 })), 'forearm');
    for (const y of [-.020, y0 + .024]) { const k = fl * .72 * Math.pow(1 - clamp((y - v0) / (-.003 - v0)), 2); buckle(s, y, .0048 + k * .8, { f: hide, metal: trim, w: .0074, a: PI, arc: [A - .16, TAU - A + .16, .0030 + k * .2] }); };
    leaves(s, at(T, 0, 0, 10, 11, 12), v0 + .004, .0060 + fl * .72, { len: .020 + .002 * T, w: .0122, cup: .16, curl: .55, tilt: .05, ridge: .0007, thick: .0016, nu: 5, nv: 5, fin: body, rim: trim }, { out: .20 }); // 蓮葉護臂：葉片掛在臂甲下緣，一片壓一片
    if (T > 2) leaves(s, T + 8, -.0070, .0064, { len: .0150 + .001 * T, w: .0068, cup: .20, curl: .40, tilt: .02, thick: .0014, nu: 4, nv: 4, fin: trim }, { a0: -1.9, a1: 1.9, out: .10 }); }
  if (T > 2) { const scroll = (m) => [K.volute(.5 + m * .235, .70, .075, .012, m > 0 ? 2.6 : PI - 2.6, m * -1.4, 20), [[.5 + m * .30, .66], [.5 + m * .32, .46], [.5 + m * .25, .26], [.5 + m * .10, .13]], K.volute(.5 + m * .315, .33, .050, .010, m > 0 ? 2.9 : PI - 2.9, m * 1.3, 16)]; // 主甲兩側錯金卷草
    put(s, [1, -1].flatMap((m) => scroll(m).map((q) => K.strip(main.at, q, { w: .00046, groove: .00036, fin: trim, seg: q.length > 9 ? 0 : 14, smoothPath: q.length < 9 })))); }
  /* 手背紋章 */
  const c = main.at(.5, .46), up = [0, 1, 0];
  if (T === 1) { put(s, stick(K.loft({ prof: [[.0112, -.0012], [.0112, .0012], [.0092, .0018], [.0086, .0010], [.0066, .0010], [.0060, .0026], [.0030, .0050], [0, .0056]], seg: 22, bevel: .0003, flute: null, fin: trim }).rotateX(PI / 2), c, up)); put(s, arr(8, (k) => { const a = k / 8 * TAU, q = K.petal({ len: .0082, w: .0030, cup: .3, curl: .35, tilt: .20, thick: .0012, nu: 4, nv: 4, fin: trim }); return stick(X(q, { r: [0, 0, a], p: [-Math.sin(a) * .0090, Math.cos(a) * .0090, .0006] }), c, up); })); return finish(s, .145, .034); }
  /* 沉盤鑲座＋十字金剛杵＋寶珠 */
  const vl = at(T, 0, 0, .0190, .0205, .0215), R = .0128;
  put(s, stick(K.loft({ prof: [[R, -.0020], [R, .0010], [R * .90, .0016], [R * .86, .0006], [0, .0006]], seg: 26, bevel: .00025, fin: trim }).rotateX(PI / 2), c, up)); put(s, stick(K.loft({ prof: [[R * .85, 0], [R * .84, .0008], [0, .0008]], seg: 20, bevel: 0, fin: dark }).rotateX(PI / 2), c, up));
  put(s, [stick(vajra(vl, .0056, trim, { sg: 8, ps: 4 }), c, up, 1, .0032), stick(X(vajra(vl * .82, .0052, T > 2 ? J('silver') : trim, { sg: 8, ps: 4 }), { r: [0, 0, PI / 2] }), c, up, 1, .0026)]);
  put(s, K.cab(lift(c, .0050).slice(0, 3), c.slice(3), .0052, { bezel: trim, claws: 4, seg: 16, facet: false }));
  if (T >= 3) {
    /* 護翼：鉸在護臂兩側的三層翼片，由長到短疊起 */
    const n = T, base = -.014; for (const m of [1, -1]) { const p = armPt(m * 1.45, base, .0085); put(s, arr(n, (i) => X(K.petal({ len: .046 + .004 * (T - 3) - .0075 * i, w: .0066, cup: .16, curl: -.30, tilt: .12, ridge: .0009, thick: .0018, nu: 4, nv: 6, fin: i % 2 ? trim : body, rim: trim }), { r: [0, 0, -m * (1.95 - .42 * i)], p: [p[0], p[1] + i * .0016, p[2] + .0026 + i * .0011] })), 'forearm'); put(s, stick(K.loft({ prof: [[.0066, -.0040], [.0066, .0070], [.0050, .0082], [.0024, .0092], [0, .0094]], seg: 14, bevel: .0004, fin: trim }).rotateX(PI / 2), [...p.slice(0, 3), 0, 0, 1], up), 'forearm'); }
    /* 浮空金剛杵 */
    const vj = vajra(.028 + .003 * (T - 3), .0076, trim, { sg: 8, ps: 5 }); for (const m of [1, -1]) put(s, [vj, K.join([1, -1].map((e) => X(K.loft({ prof: [[0, -.0030], [.0030, 0], [0, .0030]], seg: 8, bevel: 0, fin: 'gem' }), { p: [0, e * (.034 + .003 * (T - 3)), 0] })))], 'hand', { p: [m * .068 + .003, .034, .012], bob: .005, ph: m, spin: m * 1.1 });
  }
  if (T >= 4) {
    /* 腕後法輪：套在護臂上、立在拳後，外輞起雙弦、八輻如杵、輞外八峰；內圈讓出手臂，不遮拳也不遮前臂 */
    const RW = .070, an = { p: [.002, -.020, -.002], tilt: .38, spin: .45 }, wheel = [K.ring(RW, .0040, { seg: 40, rad: 6, flat: .75, fin: trim }), K.ring(RW * .90, .0013, { seg: 32, rad: 4, fin: J('silver') }), K.ring(RW * .66, .0026, { seg: 30, rad: 5, flat: .8, fin: trim })];
    const sp = turn([[.0018, RW * .66], [.0032, RW * .71], [.0018, RW * .75], [.0024, RW * .80], [.0016, RW * .85], [.0032, RW * .90], [.0024, RW * .95]], 6, trim), pk = X(turn([[.0050, RW + .0022], [.0036, RW + .0060], [.0046, RW + .0085], [.0024, RW + .0145], [0, RW + .0220]], 8, trim), { s: [1, 1, .6] }); for (let k = 0; k < 8; k++) wheel.push(X(sp, { r: [0, 0, k * PI / 4] }), X(pk, { r: [0, 0, k * PI / 4] }), X(K.ring(.0032, .0008, { seg: 8, rad: 4, fin: trim }), { p: [Math.cos((k + .5) * PI / 4) * RW, Math.sin((k + .5) * PI / 4) * RW, .0030] }), stud([Math.cos((k + .5) * PI / 4) * RW, Math.sin((k + .5) * PI / 4) * RW, .0028, 0, 0, 1], .0030, 'gem', .0024, 8));
    put(s, X(K.join(wheel), { r: [-PI / 2, 0, 0] }), 'hand', an);
    /* 腕間念珠：星月菩提與金隔珠，一線串起，緩緩轉動 */
    const RB = .0480, b1 = pearl(.0050, J('peach', { c: '#7a3a22', r: .26 }), 7, 5), b2 = pearl(.0058, J('whitejade'), 8, 5); put(s, K.join([...arr(20, (i) => X(i % 5 ? b1 : b2, { p: [Math.sin(i / 20 * TAU) * RB, 0, Math.cos(i / 20 * TAU) * RB] })), X(K.ring(RB, .0009, { seg: 40, rad: 4, fin: J('silk', { c: '#8c2a20' }) }), { r: [PI / 2, 0, 0] })]), 'hand', { p: [0, -.047, .003], spin: .55, bob: .002 });
  }
  return finish(s, at(T, 0, 0, .15, .158, .165), .036 + at(T, 0, 0, .0006, .0016, .0024));
}
/** 凡階：舊皮半指手套，熟鐵指扣綁在指根，皮繩纏手 */
function jingang0(s) {
  const hide = J('leather', { c: '#6a4429', r: .62 }), old = J('leather', { c: '#4d3222', r: .66 }), thong = J('rawhide', { c: '#a07c50', r: .66 }), hemp = J('hemp', { c: '#a08558' }), iron = J('iron', { c: '#7d7c7a', p: .45, r: .46 }), yarn = J('twine', { c: '#b89a68' });
  glove(s, hide, { half: .60, hem: { r: .0011, fin: old }, cell: .0039, sg: 10, mid: 2 }); palmPatch(s, J('suede', { c: '#6f5138' }), yarn); pad(s, old, yarn, { quilt: 0, puff: .0014, nu: 12, nv: 10 });
  const bar = (off, w, t, f, x0, x1, dy) => tape(arr(19, (i) => { const x = lerp(x0, x1, i / 18); return back(x, knuckle(x) - dy, off); }), w, t, { fin: f, round: false, wear: .75, dark: .3 });
  put(s, [bar(.0012, .0140, .0016, old, -.0225, .0320, .0050), bar(.0026, .0088, .0030, iron, -.0205, .0300, .0046)]); // 皮墊上壓一道熟鐵扁梁
  F4.forEach((n, k) => { const j = HAND[n].j[0], p = back(j[0], j[1] - .0046, .0048), r = [.0060, .0063, .0060, .0053][k]; put(s, aim(K.loft({ prof: [[r, -.0014], [r * .98, .0016], [r * .72, .0044], [r * .34, .0058], [0, .0061]], n: 2.7, seg: 12, bevel: .0004, fin: iron }), p.slice(0, 3), [p[3] * .6, .22, .95])); hoop(s, n, 1, .30, iron, { off: .0017, w: .0040, th: .0013 }); hoop(s, n, 1, .47, thong, { off: .0014, w: .0024, th: .0009, round: true }); });
  for (const x of [-.0165, .0265]) put(s, stud(back(x, knuckle(x) - .0046, .0054), .0017, iron, .0012));
  for (const o of [0, .0042]) put(s, tape(lace([[-118, .004 + o], [-60, .013 + o], [-12, .026 + o * .6], [32, .040 + o * .4], [72, .0475], [130, .0470], [180, .0430 - o * .4], [230, .0410 - o * .5], [272, .0360 - o], [318, .0330 - o, .0004], [360, .0215 - o, .0016], [402, .0085 - o, .0006], [440, .0010 - o]], 54, .0030), .0036, .0014, { fin: thong, round: true })); // 皮繩在手背交叉成八字
  const H = { y0: -.045, y1: .0045, at: (a, y, o) => armPt(a, y, .0046 + o), rx: () => .028, rz: () => .028 }; cuff(s, old, -.0445, .003, .0018, { nu: 20, nv: 3 }); put(s, K.spiral(H, { w: .0125, t: .0014, pitch: .0092, lap: .30, seg: 20, prof: 3, fin: hide }), 'forearm');
  for (const [y, k] of [[-.0315, 2], [-.0085, 2]]) for (let i = 0; i < k; i++) put(s, wire(loop(y + i * .0027, .0078, 22, .0005), .0013, { seg: 44, rad: 5, fin: hemp, closed: false }), 'forearm'); // 麻繩勒兩道
  const kp = armPt(.75, -.030, .0092); put(s, [aim(K.loft({ prof: [[0, -.0030], [.0030, -.0018], [.0034, .0006], [.0020, .0026], [0, .0030]], seg: 8, bevel: 0, fin: hemp }), kp.slice(0, 3), [1, .5, 1]), ...[.55, .95].map((a, i) => wire([kp, armPt(a, -.038, .0088), armPt(a + (i ? .12 : -.10), -.048, .0080), armPt(a + (i ? .05 : -.02), -.057 - i * .004, .0084)], .0012, { seg: 10, rad: 5, fin: hemp }))], 'forearm');
  return finish(s, .14, .030);
}

/* ══ 二、虎魄爪：獸皮、獸毛、骨與爪。爪從鑄座裡長出來，虎首是真的雕出來的 ══ */
/** 彎爪：由 p 沿 d 伸出、往 -u 勾；截面背厚腹薄，尖端收成針；frac 為從根部起算的套口位置 */
function talon(p, d, u, L, r, { hook = .45, flat = .60, seg = 12, rad = 7, fin: f = 'steel', zone = 0, wear = 0, root = false } = {}) {
  const P = (t) => { const a = L * t * (1 - .12 * t), b = L * (.16 * Math.sin(PI * t * .8) - hook * t * t * t); return [p.x + d.x * a + u.x * b, p.y + d.y * a + u.y * b, p.z + d.z * a + u.z * b]; }, sd = new V3().crossVectors(d, u), rows = arr(seg + 1, (j) => { const t = j / seg, c = P(t), a = P(Math.max(0, t - .02)), b = P(Math.min(1, t + .02)), tg = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), up = new V3().crossVectors(sd, tg).multiplyScalar(-1), k = r * Math.pow(1 - t, .56) * (1 - .10 * t) * (root ? smooth(-.10, .30, t) : 1) + 1e-5; if (up.dot(u) < 0) up.negate(); return arr(rad + 1, (i) => { const e = i / rad * TAU, x = Math.sin(e), y = Math.cos(e), q = (y < 0 ? 1.05 : .92) * y, w = x * flat * (y < 0 ? 1 - .45 * y * y : 1); return [c[0] + (up.x * q + sd.x * w) * k, c[1] + (up.y * q + sd.y * w) * k, c[2] + (up.z * q + sd.z * w) * k]; }); });
  return net(rows, f, { closed: true, U: (j, i) => i / rad * TAU * r, V: (j) => j / seg * L, ao: (j) => lerp(.45, 1, smooth(0, 3, j)), wear: (j, i) => wear * (smooth(.5, 1, j / seg) * .6 + (i === (rad + 1) >> 1 ? .5 : 0)), ...(zone && { hw: () => .010, zone: (j) => zone * smooth(.02, .15, j / seg) }) });
}
/** 爪座：頸、弦、喇叭口的鑄銅套，套在爪根 */
const socket = (p, d, r, f, h = r * 1.5, sg = 9) => aim(turn([[r * 1.00, -h * .55], [r * 1.28, -h * .42], [r * 1.26, -h * .28], [r * 1.08, -h * .16], [r * 1.10, h * .24], [r * 1.32, h * .36], [r * 1.24, h * .56], [r * .90, h * .54]], sg, f), [p.x, p.y, p.z], [d.x, d.y, d.z]);
/** 毛皮：一根根細毛（每根三個三角形），由遠端往近端層層蓋；法線多半跟著皮面走，明暗才像一整片皮草而不是一地葉子。
 *  at(a,j)→[x,y,z,nx,ny,nz] 毛根，dir 毛向，tint(a,y,r)→顏色 */
function fur(list, { len = .013, w = .0010, lie = .2, tint, dir = [0, -1, 0] }) {
  const R = kit.rng(11), n = list.length, pos = new Float32Array(n * 15), nor = new Float32Array(n * 15), uv = new Float32Array(n * 10), bk = new Float32Array(n * 20), col = new Float32Array(n * 15), idx = new Uint32Array(n * 9), K0 = [0, 0, .52, .52, 1], W0 = [-1, 1, -.85, .85, 0], ao = [.55, .55, .9, .9, 1];
  for (let q = 0; q < n; q++) { const p = list[q], [x, y, z, nx, ny, nz] = p, L = len * (.70 + .55 * R()), sw = (R() - .5) * .30, a0 = lie * (.6 + .9 * R()); let dx = dir[0] + nz * sw, dy = dir[1], dz = dir[2] - nx * sw; const d = dx * nx + dy * ny + dz * nz; dx -= nx * d; dy -= ny * d; dz -= nz * d; const l = hyp(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; const sx = dy * nz - dz * ny, sy = dz * nx - dx * nz, sz = dx * ny - dy * nx, c = tint(p, R()), br = .92 + .16 * R(), cv = (R() - .5) * .16;
    for (let k = 0; k < 5; k++) { const o = q * 5 + k, t = K0[k], a = a0 * (1 - .35 * t), m = L * t, u = m * Math.cos(a), h = m * Math.sin(a) + .0004, s = W0[k] * w * (k < 2 ? 1 : 1) + cv * m * t; pos[o * 3] = x + dx * u + nx * h + sx * s; pos[o * 3 + 1] = y + dy * u + ny * h + sy * s; pos[o * 3 + 2] = z + dz * u + nz * h + sz * s; const e = W0[k] * .22 + sw * .5; nor[o * 3] = nx + sx * e + dx * .35; nor[o * 3 + 1] = ny + sy * e + dy * .35; nor[o * 3 + 2] = nz + sz * e + dz * .35; const g = hyp(nor[o * 3], nor[o * 3 + 1], nor[o * 3 + 2]); for (let i = 0; i < 3; i++) { nor[o * 3 + i] /= g; col[o * 3 + i] = c[i] * br; } uv[o * 2] = q * .7 + W0[k] * .02; uv[o * 2 + 1] = .1 + t * .2; bk[o * 4] = ao[k]; }
    const o = q * 5; idx.set([o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4], q * 9); }
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2]; if ((uy * vz - uz * vy) * nor[a] + (uz * vx - ux * vz) * nor[a + 1] + (ux * vy - uy * vx) * nor[a + 2] < 0) { const m = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = m; } }
  const g = new GX.BufferGeometry(), A = (k, v, s) => g.setAttribute(k, new GX.BufferAttribute(v, s)); A('position', pos, 3); A('normal', nor, 3); A('uv', uv, 2); A('aB', new Float32Array(n * 2 * 5), 2); A('aBake', bk, 4); g.setIndex([...idx]); K.paint(g, J('floss', { c: '#ffffff', r: .78 })); A('color', col, 3); return g;
}
/** 護臂上的虎皮：橘底、斜走的黑紋、掌側漸成米白 */
function furCuff(s, y0, y1, ex, { rows = 5, n = 70, len = .013, C, lie = .22, w = .0007, stripe = 1, bone = 'forearm' }) {
  const over = (y) => ex + .0040 * smooth(-.028, -.041, y) /* 蓋過衣服護腕上的菱形玉扣 */, R = kit.rng(3), P = [], [A, B, D] = C.map((c) => J('floss', { c }).c); for (let j = 0; j < rows; j++) { const y = lerp(y0, y1, rows > 1 ? j / (rows - 1) : 0); for (let i = 0; i < n; i++) { const a = -PI + (i + (j % 2) * .5 + R() * .8) / n * TAU, p = armPt(a, y + (R() - .5) * .005, over(y) + R() * .0006); p.a = a; P.push(p); } }
  const tint = ([, y], a, r) => { const m = Math.abs(a), edge = Math.sin(y * 250 + m * 1.6 + Math.sin(a * 3) * .9 + Math.sin(a * 7.3) * .5) + (r - .5) * .24; return stripe && edge > .20 && Math.sin(m * 4.6 + y * 60) > -.72 ? D : m > 2.1 + r * .4 ? B : A; };
  put(s, fur(P, { len, lie, w, tint: (p, r) => tint(p, p.a, r) }), bone); if (rows < 4) return; // 毛底先襯一層同色絨，毛縫裡看到的也是毛
  const nv = 9, g = net(arr(nv + 1, (j) => arr(41, (i) => armPt(-PI + i / 40 * TAU, lerp(Math.min(y0, y1) - len * .62, Math.max(y0, y1) + .001, j / nv), over(lerp(Math.min(y0, y1) - len * .62, Math.max(y0, y1) + .001, j / nv)) + .0002).slice(0, 3))), J('floss', { c: '#ffffff', r: .85 }), { closed: true, U: (j, i) => i * .9, V: () => .1, ao: () => .62 }), c = g.attributes.color.array; for (let j = 0; j <= nv; j++) for (let i = 0; i < 41; i++) { const q = tint([0, lerp(Math.min(y0, y1) - len * .1, Math.max(y0, y1) + len * .3, j / nv)], -PI + i / 40 * TAU, .5); c.set(q, (j * 41 + i) * 3); } put(s, g, bone);
}

/** 虎首：y 朝指根為額、朝腕為口；z 為離底高。單位公尺，全高約 46 公釐 */
const HEADS = new Map();
function tigerHead(q) {
  if (HEADS.has(q)) return HEADS.get(q); const S = K.SD, mm = .001, V = (x, y, z) => [x * mm, y * mm, z * mm];
  const brow = [V(2.5, 5.0, 12.5), V(8, 9.0, 12.2), V(14.5, 9.2, 7.5)], lipU = [V(0, -9.6, 16.8), V(3.6, -11.6, 15.2), V(8.0, -10.6, 11.4), V(11.5, -7.5, 8)], ruff = [V(13.5, 4, 3.5), V(16.5, -3, 3.5), V(14.0, -11.5, 3)], ruff2 = [V(16.5, 3, 1.6), V(20.0, -4, 1.8), V(16.5, -14, 1.5)];
  const f = (X0, y, z) => { const x = Math.abs(X0); let d = S.ell(x, y, z, 0, 3.5 * mm, .5 * mm, 17.5 * mm, 17 * mm, 11.5 * mm);
    d = S.smin(d, S.ell(x, y, z, 9.5 * mm, -4.5 * mm, 4 * mm, 8.5 * mm, 9 * mm, 7.5 * mm), .005); // 顴
    d = S.smin(d, S.cap(x, y, z, V(0, 8, 10), V(0, -5.5, 15), .0046, .0036), .004); // 鼻梁
    d = S.smin(d, S.ell(x, y, z, 4.3 * mm, -8.2 * mm, 11.5 * mm, 5.4 * mm, 5.2 * mm, 5.6 * mm), .003); // 上唇肉墊
    d = S.smin(d, S.rope(x, y, z, brow, (t) => .0030 - .0009 * t), .0022); // 眉骨
    d = S.smin(d, S.ell(x, y, z, 0, -17.5 * mm, 7.0 * mm, 6.2 * mm, 3.4 * mm, 5.0 * mm), .0035); // 下頷
    d = S.smin(d, S.rope(x, y, z, ruff, () => .0036), .0024); d = S.smin(d, S.rope(x, y, z, ruff2, () => .0026), .0016); // 頰鬃兩道
    const ear = S.smax(S.ell(x, y, z, 14.0 * mm, 18.2 * mm, 3.4 * mm, 5.8 * mm, 6.4 * mm, 4.0 * mm), -S.ell(x, y, z, 13.6 * mm, 18.6 * mm, 7.0 * mm, 3.7 * mm, 4.4 * mm, 4.4 * mm), .001); d = S.smin(d, ear, .0025);
    d = S.smax(d, -S.ell(x, y, z, 7.4 * mm, 3.4 * mm, 13.2 * mm, 4.0 * mm, 2.6 * mm, 4.6 * mm), .0012); // 眼窩
    d = S.smax(d, -S.ell(x, y, z, 0, -13.6 * mm, 13 * mm, 6.8 * mm, 2.4 * mm, 9.0 * mm), .0010); // 口
    d = S.smax(d, -S.rope(x, y, z, lipU, () => .0006), .0008); d = S.smax(d, -S.cap(x, y, z, V(0, -6.6, 18), V(0, -11, 17.4), .0006), .0008); // 唇線、人中
    d = S.smin(d, S.ell(x, y, z, 0, -5.4 * mm, 16.2 * mm, 3.3 * mm, 2.1 * mm, 2.0 * mm), .0008); // 鼻頭
    d = S.smax(d, -S.ball(x, y, z, 1.7 * mm, -6.0 * mm, 18.3 * mm, .0009), .0005); return Math.max(d, -z - .0035); };
  const g = K.carve(f, { b: [[-.0245, -.0245, -.0055], [.0245, .0270, .0215]], cell: q }); HEADS.set(q, g); return g;
}
const P_HP = [IRON, ...arr(4, () => pal(['#d8d4cc', '#5c5450'], ['#e0a050', '#663c14'], ['#4c3426', '#1e120e'], ['#c07a30', '#402814']))];
function hupo(T) {
  const s = start(P_HP, T); if (T === 0) return hupo0(s); const CL = at(T, 0, .032, .037, .042, .047), yarn = J('twine', { c: at(T, 0, '#a8824e', '#d09a4c', '#dca450', '#e8b45c') });
  const hide = J('leather', { c: at(T, 0, '#4a3022', '#33231c', '#2a1c19', '#301614'), r: .58 }), hide2 = J('suede', { c: at(T, 0, '#7a5534', '#6e4322', '#5e341b', '#6c2f16') }), bz = [0, J('bronze', { c: '#b08248', p: .24 }), J('oldgold', { c: '#c08a3e', r: .30 }), J('gilt', { c: '#d8963c', r: .27 }), J('gilt', { c: '#f0b040', r: .22 })][T], dk = [0, J('black'), J('shakudo', { c: '#3a302c' }), J('shakudo', { c: '#33262a' }), J('shakudo', { c: '#3c1f1c' })][T];
  const claw = [0, J('steel', { c: '#a9afb4', p: .3, r: .25 }), J('steel', { c: '#c4c9cc', p: .5, r: .21 }), J('bright', { c: '#d8dadb' }), J('bright', { c: '#ece4d4', r: .16 })][T], C = [['#b8743a', '#7a4a26', '#241712'], ['#c87c34', '#e0c9a0', '#1d1210'], ['#d07f2c', '#ecd6ac', '#1a0f0e'], ['#e08a28', '#f4e2ba', '#1e0d0b']][T - 1], v = (q) => new V3(...q);
  glove(s, hide, { sg: T > 3 ? 8 : 9, mid: 2, cell: at(T, 0, .0036, .0036, .0040, .0044) }); palmPatch(s, hide2, yarn);
  /* 掌心肉墊：指根四枚、掌心一枚大的，像虎掌 */
  for (const [a, y, r] of [[2.62, .0520, .0050], [3.02, .0545, .0054], [3.52, .0525, .0052], [4.02, .0470, .0046]]) put(s, stud(wrap(a, y, .0004), r, J('blackleather', { r: .66 }), .0026, 9));
  /* 指甲：末節整節鑄銅指帽，爪根插在帽背的座裡；中節甲、根節甲 */
  for (const n of FN) { const q = seg(n, 3), th = n === 'thumb', L = CL * (n === 'pinky' ? .80 : th ? .84 : 1), cr = .0044 + .00012 * T, off = .0022, rowsM = [[-.0010, .0004], [.0002, .0010], [.0014, .0005], [q.L * .5, 0], [q.L * .92, .0001], [q.L * 1.04, .0008], [q.L * 1.15, .0002]];
    put(s, net(rowsM.map(([m, e]) => arr(11, (j) => { const a = -j / 10 * TAU, r = fr(q, clamp(m / q.L)) + off + e; return fq(q, m, Math.cos(a) * r, -Math.sin(a) * r); })), bz, { closed: true, U: (j, i) => i * .003, V: (j) => rowsM[j][0], ao: (j) => (j === 2 ? .55 : 1), wear: (j) => (j === 1 || j === 5 ? .8 : 0) }), q.bone);
    const dd = q.d.clone().addScaledVector(q.u, .10).normalize(), p = v(fq(q, q.L * .74, q.r1 + off + .0010)); put(s, socket(p, dd, cr, dk, .0066, 9), q.bone); put(s, talon(p, dd, q.u, L, cr, { hook: .62, seg: at(T, 0, 10, 10, 10, 11), fin: claw, zone: .8, wear: 1 }), q.bone, undefined, 'blade');
    cop(s, n, 3, dk, { h: .0017, hw: .0062, a0: -1.2, a1: .35, nu: 6, nv: 6 }); if (T > 1) cop(s, n, 2, dk, { h: .0017, hw: .0062, a1: .5, nu: 6, nv: 7, rib: .0004 });
    { const g = fplate(s, n, 2, bz, { t0: .16, t1: .84, h: .0022, hw: .0063, point: .20, keel: .0010 }); if (T > 1) put(s, [.12, .88].map((u) => stud(g.at(u, .22), .0010, dk, .0006, 6)), n + 2); }
    if (!th) { const g = fplate(s, n, 1, bz, { t0: .26, t1: .84, h: .0024, hw: .0059, point: .22, keel: .0011 }); put(s, [.12, .88].map((u) => stud(g.at(u, .18), .0010, dk, .0006, 6)), n + 1); for (const e of [.42, .62]) put(s, K.strip(g.at, [[.10, e + .12], [.32, e], [.5, e + .10], [.68, e], [.90, e + .12]], { w: .00055, groove: .0002, fin: dk, seg: 10 }), n + 1); if (T > 2) { const q1 = seg(n, 2), b = v(fq(q1, q1.L * .30, q1.r0 + .0030)), dir = q1.u.clone().addScaledVector(q1.d, -.55).normalize(); put(s, [socket(b, dir, .0022, dk, .0030, 8), talon(b, dir, q1.d.clone().negate(), .0115 + .002 * (T - 3), .0021, { hook: .35, seg: 5, rad: 6, fin: claw, wear: 1 })], q1.bone); } } }
  /* 腕臂：皮筒、虎皮毛、銅箍、扣帶 */
  const y0 = at(T, 0, -.054, -.057, -.060, -.063), lin = cuff(s, hide, y0, T > 1 ? -.001 : .0008, (q) => .0024 + (T > 1 ? .0030 : .0046) * smooth(.75, .15, q), { nu: 26, nv: 6 }); put(s, K.stitches(arr(41, (i) => lin.at(i / 40, .93)), { step: .005, fin: yarn }), 'forearm'); put(s, T > 1 ? tape(arr(19, (i) => armPt(lerp(1.35, TAU - 1.35, i / 18), .0035, .0046)), .0032, .0013, { fin: hide2, round: true }) : tape(loop(.0004, .0074, 28), .0026, .0011, { fin: hide2, round: true, closed: true }), 'forearm');
  if (T === 1) { put(s, [[-.0085, .0052], [y0 + .012, .0082]].map(([y, e]) => tape(loop(y, e, 28), .0052, .0012, { fin: bz, closed: true })), 'forearm'); buckle(s, -.0225, .0050, { f: hide2, metal: bz, w: .0080, a: 2.6 }); furCuff(s, y0 - .002, y0 + .010, .0038, { rows: 5, n: 84, len: .017, C, lie: .30, w: .0008 }); furCuff(s, .0000, -.0030, .0050, { rows: 2, n: 80, len: .0058, C, stripe: 0, lie: .45 }); // 腕口與臂口鑲毛
  } else { furCuff(s, y0 + .002, -.008, .0042, { rows: at(T, 0, 0, 9, 10, 11), n: at(T, 0, 0, 82, 86, 90), len: .0125 + .0004 * T, C, lie: .10 + .02 * T, w: .0012 }); put(s, tape(loop(-.0045, .0062, 28), .0062, .0014, { fin: bz, closed: true }), 'forearm'); put(s, arr(10, (i) => stud(armPt(i / 10 * TAU, -.0045, .0074), .0015, dk, .0010)), 'forearm'); buckle(s, -.0250, .0082, { f: hide2, metal: bz, w: .0080, a: PI }); put(s, arr(7, (i) => { const a = (i - 3) * .42, p = armPt(a, -.0250, .0094); return stick(K.loft({ prof: [[.0032, -.0006], [.0030, .0010], [0, .0036]], n: 3, seg: 8, bevel: .0002, fin: bz }).rotateX(PI / 2), p); }), 'forearm');
    if (T > 2) furCuff(s, y0 - .003, y0 + .003, .0050, { rows: 3, n: 90, len: .0150, C: [C[0], C[1], C[2]], lie: .22, w: .0012 }); }
  /* 手背 */
  pad(s, hide, yarn, { puff: .0008, nu: 14, nv: 10 }); const main = backPlate([(x) => .001 + .009 * Math.abs(x), (x) => knuckle(CX + x * .0235) - .0045 - .0045 * Math.abs(Math.sin(x * PI * 1.9))], { hw: (q) => lerp(.0195, .0245 + .0004 * T, smooth(0, .8, q)), off: .0038, dome: .0010, nu: T > 1 ? 18 : 24, nv: T > 1 ? 12 : 20, fin: T === 1 ? bz : dk, thick: .0015, h: T > 1 ? null : (u, w) => { let d = 0; for (const i of [-1, 0, 1]) { const t = clamp((w - .16) / .70), x = .5 + i * .20 + .10 * (t - .5) + .10 * t * t - .05, g = .040 * Math.sin(PI * clamp(t, .02, .98)) + .004; if (w > .14 && w < .88) { const e = (u - x) / g; d -= .0016 * Math.exp(-e * e * 1.6); d += .0007 * Math.exp(-(((Math.abs(e) - 1.5) / .45) ** 2)); } } return d; } }); put(s, main); // 銅甲爪痕：三道抓裂的深溝，溝緣翻起
  put(s, tape([...arr(17, (i) => main.at(.02 + i / 16 * .96, .985)), ...arr(12, (i) => main.at(.985, .96 - i / 11 * .92)), ...arr(17, (i) => main.at(.98 - i / 16 * .96, .015)), ...arr(12, (i) => main.at(.015, .04 + i / 11 * .92)), main.at(.02, .985)], .0022, .0010, { fin: T === 1 ? dk : bz, round: true, closed: true }));
  put(s, [[.09, .08], [.91, .08], [.075, .86], [.925, .86]].map(([a, b]) => stud(main.at(a, b), .0018, T === 1 ? dk : bz, .0012, 8))); if (T === 1) { for (const n of F4) { const j = HAND[n].j[0], p = back(j[0], j[1] - .0035, .0052); put(s, aim(K.loft({ prof: [[.0050, -.0020], [.0047, .0010], [.0030, .0034], [0, .0042]], seg: 10, bevel: .0003, fin: bz }), p.slice(0, 3), [p[3] * .5, .25, .9])); } return finish(s, .165, .032); }
  /* 虎首鑄件：底座一圈鬃葉，頭坐在鬃上，獠牙、琥珀睛另鑲 */
  const k = at(T, 0, 0, .92, .98, 1.04), c = main.at(.5, .50), raw = tigerHead(.0020), H = K.paint(raw.clone(), bz);
  const S = (g, h = 0) => stick(g, c, [0, 1, 0], k, .0012 + h), parts = [H], on = K.drape(raw, .0009), ink = (pts, w) => parts.push(K.strip((x, y) => on(x, y), pts.map(([x, y]) => [x * .001, y * .001]), { w: w * .001, groove: 0, lift: .00016, fin: J('inkstone', { c: '#15100d', r: .55 }), seg: pts.length * 3 }));
  for (const [y, w] of [[17.4, 4.2], [14.0, 3.2], [10.6, 4.6]]) ink([[-w, y - .9], [0, y + .2], [w, y - .9]], .85); ink([[0, 17.4], [0, 10.4]], .80); // 額上王字
  for (const m of [1, -1]) { for (const L of [[[6, 14.5], [9.5, 13.2], [12, 10.5]], [[13.2, 1.8], [16.5, .4], [19.6, -2.6]], [[12.4, -3.6], [15.6, -5.8], [18.4, -9.6]], [[10.2, -8.6], [12.8, -11.2], [14.6, -14.6]]]) ink(L.map(([x, y]) => [x * m, y]), .95);
    parts.push(X(pearl(.0036, J('inkstone', { c: '#1a1210', r: .6 }), 9, 5), { p: [m * .0137, .0186, .0024], s: [1, 1.2, .42] })); // 耳窩
    parts.push(X(pearl(.0027, J('jade', { c: '#ff9a1c', p: 1, r: .08 }), 10, 7), { p: [m * .0074, .0036, .0096], s: [1.25, .82, .9], r: [0, 0, m * .30] }), X(pearl(.0010, J('blacklacquer'), 6, 5), { p: [m * .0072, .0036, .0118], s: [.55, 1.5, .5] })); // 琥珀睛、豎瞳
    parts.push(talon(new V3(m * .0050, -.0108, .0128), new V3(m * .05, -.97, .20).normalize(), new V3(0, .2, .97), .0112 + .0008 * T, .0016, { hook: .30, flat: .85, seg: 6, rad: 6, fin: 'ivory' }), talon(new V3(m * .0036, -.0165, .0110), new V3(m * .05, .95, .30).normalize(), new V3(0, -.3, .95), .0058, .0011, { hook: .2, flat: .85, seg: 4, rad: 5, fin: 'ivory' })); }
  parts.push(X(pearl(.0021, J('blacklacquer', { r: .22 }), 10, 6), { p: [0, -.0050, .0172], s: [1.55, .92, .62], r: [.35, 0, 0] }), X(pearl(.0046, J('lacquer', { c: '#5a1512', r: .3 }), 9, 5), { p: [0, -.0142, .0068], s: [1.2, .42, .9] })); // 鼻頭、口中硃漆
  put(s, parts.map((g) => S(g)));
  /* 頰鬃：一綹綹鑄毛，由頰側往腕後掃，長短錯落；額上留空給耳朵 */
  const lay = at(T, 0, 0, 2, 3, 3), nm = 8; for (let q = 0; q < lay; q++) for (let i = 0; i < nm; i++) for (const m of [1, -1]) { const v = (i + q * .5) / nm, a = lerp(1.02, 3.02, v), sx = Math.sin(a) * m, cy = Math.cos(a), sw = lerp(.55, .10, v), d = new V3(sx * Math.cos(sw) + 0, cy - sw * .8, .10 + .10 * q).normalize(), u = new V3(-m * Math.cos(a), Math.sin(a) * -1, 0); u.addScaledVector(d, -u.dot(d)).normalize(); if (i === nm - 1 && m < 0 && q % 2 === 0) continue; const L = (.0165 + .0014 * T) * (1 - .14 * q) * (.86 + .28 * Math.abs(Math.sin(i * 2.3 + q))); put(s, S(talon(new V3(sx * .0140, cy * .0145 - .002, -.0010 + q * .0017), d, u, L, .0030, { hook: .22 * (i % 2 ? 1 : .5), flat: .62, seg: 5, rad: 5, fin: (i * 2 + q) % 5 === 0 ? dk : q === 1 && T > 2 ? claw : bz, wear: .9 }))); }
  if (T >= 3) {
    /* 指根背爪：三支長爪由鑄座伸出，座鉚在護節上 */
    for (const n of ['index', 'middle', 'ring']) { const j = HAND[n].j[0], b = back(j[0], j[1] - .0050, .0055), d = new V3(0, .955, .30).normalize(), u = new V3(0, -.30, .955).normalize(), p = v(b.slice(0, 3)); put(s, [socket(p, d, .0046, bz, .0110, 10), stick(K.loft({ prof: [[.0068, -.0020], [.0068, -.0002], [.0052, .0010], [0, .0012]], rz: 1, seg: 12, bevel: .0003, fin: dk }).rotateX(PI / 2), b, [0, 1, 0], 1, -.0022)]); put(s, talon(p, d, u, (.046 + .008 * (T - 3)) * (n === 'middle' ? 1.14 : 1), .0045, { hook: .20, flat: .46, seg: 11, rad: 8, fin: claw, zone: .8, wear: 1 }), undefined, undefined, 'blade'); }
    /* 浮空獠牙：象牙帶銅根套 */
    for (const m of [1, -1]) for (let i = 0; i < 2; i++) { const d = new V3(m * .25, .968, 0).normalize(), u = new V3(m * .968, -.25, 0).normalize(), p = new V3(0, -.024, 0), r = .0062 - .001 * i; put(s, [talon(p, d, u, .058 - .014 * i + .005 * (T - 3), r, { hook: .42, flat: .72, seg: 10, rad: 8, fin: J('ivory', { c: '#efe2c4' }) }), socket(p, d, r * .98, bz, .0095, 10)], 'hand', { p: [CX + m * (.052 + .009 * i), .030 - .040 * i, .004], bob: .005, ph: m + i * 2, sway: m * .003 }); }
  }
  if (T >= 4) {
    /* 爪影成輪：六道靈爪張在掌後；虎魄：一塊琥珀懸在指前，金爪抱住 */
    for (const m of [1, -1]) for (let i = 0; i < 3; i++) { const a = m * (.30 + .42 * i), d = new V3(Math.sin(a), Math.cos(a), 0), u = new V3(Math.cos(a) * m, -Math.sin(a) * m, 0), o = d.clone().multiplyScalar(.060); put(s, talon(o, d, u, .078 - .012 * i, .0082 - .0012 * i, { root: true, hook: .34, flat: .16, seg: 12, rad: 6, fin: 'gem' }), 'hand', { p: [CX, .040, -.026], bob: .004, ph: i * .7 }, 'crystal'); }
    const am = [K.loft({ prof: [[0, -.0135], [.0052, -.0095], [.0078, -.0010], [.0062, .0070], [0, .0130]], seg: 7, bevel: .0005, fin: J('jade', { c: '#f08a14', p: 1, r: .10 }) }), K.loft({ prof: [[.0008, -.0150], [.0036, -.0138], [.0058, -.0100], [.0050, -.0098]], seg: 12, bevel: .0002, fin: bz }), ...arr(4, (i) => { const a = i / 4 * TAU, R = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; return K.sweep([R(.0050, -.0105), R(.0086, -.0035), R(.0082, .0035), R(.0055, .0075)], (t) => .0010 * (1 - .6 * t), { seg: 6, rad: 5, fin: bz, wear: .5 }); })]; put(s, K.join(am), 'hand', { p: [CX, .188, -.010], bob: .005, spin: .8 });
    const bd = J('jade', { c: '#e87e18', p: 1, r: .12 }), bone = J('ivory', { c: '#e8d9b4' }); put(s, K.join([X(K.ring(.0500, .0008, { seg: 36, rad: 4, fin: J('silk', { c: '#5a2a16' }) }), { r: [PI / 2, 0, 0] }), ...arr(12, (i) => { const a = i / 12 * TAU, p = [Math.sin(a) * .0500, 0, Math.cos(a) * .0500]; return i % 2 ? X(pearl(.0048, bd, 9, 6), { p }) : talon(new V3(p[0], .004, p[2]), new V3(0, -1, 0), new V3(Math.sin(a), 0, Math.cos(a)), .020, .0030, { hook: -.25, flat: .7, seg: 6, rad: 6, fin: bone }); })]), 'hand', { p: [0, -.020, .003], spin: .6 });
  }
  return finish(s, at(T, 0, 0, .175, .185, .195), .036 + at(T, 0, 0, .0005, .0012, .002));
}
/** 凡階：生皮手套，熟鐵爪釘在皮指套上，手背三根鐵爪骨由皮帶勒住 */
function hupo0(s) {
  const hide = J('leather', { c: '#5a3d28', r: .64 }), raw = J('rawhide', { c: '#8e6e48', r: .70 }), old = J('leather', { c: '#3f2a1c', r: .66 }), yarn = J('twine', { c: '#b39a70' }), iron = J('iron', { c: '#8a8985', p: .50, r: .44 }), rust = J('rusty', { c: '#74706a', p: .8 });
  glove(s, hide, { sg: 8, mid: 2, cell: .0047 }); palmPatch(s, raw, yarn, {}); pad(s, old, yarn, { quilt: 0, puff: .0012, nu: 10, nv: 8 });
  for (const n of FN) { const q = seg(n, 3), th = n === 'thumb', L = .022 * (n === 'pinky' ? .84 : 1), p = new V3(...fq(q, q.L * .66, q.r1 + .0024)), dd = q.d.clone().addScaledVector(q.u, .10).normalize(); // 皮指套外包一圈鐵箍，爪根壓在箍下
    put(s, talon(p, dd, q.u, L, .0032, { hook: .70, seg: 7, rad: 6, fin: iron, wear: .8 }), q.bone); hoop(s, n, 3, .62, rust, { off: .0022, w: .0062, th: .0010 }); put(s, tape(arr(7, (i) => { const a = lerp(-1.1, 1.1, i / 6), r = q.r1 + .0040 + .0018 * Math.cos(a); return [...fq(q, q.L * .66, Math.cos(a) * r, Math.sin(a) * r * .92), ...new V3().addScaledVector(q.u, Math.cos(a)).addScaledVector(q.s, Math.sin(a)).toArray()]; }), .0052, .0010, { fin: rust }), q.bone); if (!th) hoop(s, n, 1, .50, raw, { off: .0014, w: .0036, th: .0009 }); }
  for (const n of ['index', 'middle', 'ring']) { const j = HAND[n].j[0], C = arr(9, (i) => { const t = i / 8, x = lerp(CX + (j[0] - CX) * .45, j[0], t), y = lerp(.006, j[1] - .001, t); return back(x, y, .0040 + .0008 * t); }); put(s, tape(C, (t) => lerp(.0052, .0066, t), .0022, { fin: iron, round: true, wear: .7 })); put(s, [stud(lift(C[7], .0020), .0018, rust, .0013), stud(lift(C[1], .0020), .0016, rust, .0012)]); }
  put(s, tape(arr(13, (i) => { const x = lerp(-.0215, .0275, i / 12); return back(x, .0400 + .003 * Math.cos((x - CX) * 60) - (x < -.012 ? .004 : 0), .0064); }), .0072, .0014, { fin: raw })); for (const x of [-.0190, .0250]) put(s, stud(back(x, x < 0 ? .0375 : .0410, .0076), .0016, iron, .0011)); // 皮帶把三根爪骨勒在一起
  const H = { y0: -.050, y1: .0045, at: (a, y, o) => armPt(a, y, .0040 + o), rx: () => .028, rz: () => .028 }; cuff(s, old, -.0495, .003, .0018, { nu: 16, nv: 2 }); put(s, tape(loop(.0030, .0040, 26), .0046, .0014, { fin: raw, round: true, closed: true }), 'forearm'); cuff(s, hide, -.0500, .0010, (v) => .0030 + .0012 * (1 - v), { nu: 24, nv: 6 });
  for (const y of [-.014, -.036]) buckle(s, y, .0056, { f: raw, metal: iron, w: .0095, a: .9, tail: .7 }); put(s, K.stitches(arr(33, (i) => armPt(i / 32 * TAU, -.0475, .0056)), { step: .005, fin: yarn }), 'forearm');
  return finish(s, .15, .028);
}

/* ══ 三、天蠶靈手：細織絲手衣、刺繡、銀花絲與白玉蓮。輕、薄、細，和重甲相反 ══ */
/** 絲織得比麻密：把公尺座標縮細，經緯就細 */
const fine = (g, k = 2.6) => { const u = g.attributes.uv.array; for (let i = 0; i < u.length; i++) u[i] *= k; return g; };
/** 手背平面上的線稿 → 貼著手背的點列 */
const onBack = (P, off, n = 0) => { let Q = P; if (P.length > 2 && n) Q = new GX.CatmullRomCurve3(P.map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getPoints(n).map((q) => [q.x, q.y]); return Q.map(([x, y]) => back(x, y, off)); };
/** 鏈：一環扣一環，相鄰兩環互轉九十度；沿點列等距排 */
function chain(P, f, { r = .00125, w = .00036, pitch = .0030 } = {}) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + dist(P[i - 1], P[i])); const n = Math.max(2, Math.round(L.at(-1) / pitch)), at = (s) => { let i = 1; while (i < P.length - 1 && L[i] < s) i++; const t = clamp((s - L[i - 1]) / (L[i] - L[i - 1] || 1)); return P[i].map((v, k) => lerp(P[i - 1][k], v, t)); }, base = X(K.ring(r, w, { seg: 6, rad: 3, fin: f, wear: .5 }), { s: [.78, 1.42, 1] }), m = new GX.Matrix4();
  return K.join(arr(n, (k) => { const s = (k + .5) / n * L.at(-1), p = at(s), a = at(Math.max(0, s - .001)), b = at(Math.min(L.at(-1), s + .001)), y = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), z = new V3(p[3], p[4], p[5]).addScaledVector(y, -(p[3] * y.x + p[4] * y.y + p[5] * y.z)).normalize(), x = y.clone().cross(z), c = k % 2 ? .95 : -.62, X1 = x.clone().multiplyScalar(Math.cos(c)).addScaledVector(z, Math.sin(c)), Z1 = X1.clone().cross(y); return X(base, { q: new GX.Quaternion().setFromRotationMatrix(m.makeBasis(X1, y, Z1)), p: [p[0], p[1], p[2]] }); }));
}
/** 盛蓮：由外到內數層玉瓣、銀托、金蕊、寶珠；k 大小 */
function bloom(k, { outer, inner, seat, gold, third = null }) {
  const out = [], rowOf = (n, o, r0, z, off) => { const g = K.petal(o); for (let i = 0; i < n; i++) out.push(X(g, { r: [0, 0, -(i / n * TAU + off)], p: [Math.sin(i / n * TAU + off) * r0, Math.cos(i / n * TAU + off) * r0, z] })); };
  rowOf(8, { len: .0185 * k, w: .0064 * k, cup: .42, curl: .55, tilt: .24, ridge: .0004, thick: .0011, nu: 5, nv: 5, fin: outer, rim: seat }, .0042 * k, .0006, 0); rowOf(8, { len: .0140 * k, w: .0054 * k, cup: .55, curl: .15, tilt: .62, ridge: .0003, thick: .0011, nu: 4, nv: 5, fin: inner, rim: third ? seat : null }, .0036 * k, .0016, PI / 8); if (third) rowOf(6, { len: .0100 * k, w: .0044 * k, cup: .6, curl: -.25, tilt: .98, ridge: .0002, thick: .0010, nu: 4, nv: 4, fin: third }, .0030 * k, .0026, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = .0040 * k, h = .0058 * k; out.push(wire([[Math.sin(a) * r * .8, Math.cos(a) * r * .8, .002], [Math.sin(a) * r * 1.18, Math.cos(a) * r * 1.18, h]], .00026, { seg: 2, rad: 3, fin: gold }), X(pearl(.00062 * k, gold, 5, 3), { p: [Math.sin(a) * r * 1.2, Math.cos(a) * r * 1.2, h] })); } // 花蕊
  out.push(K.cab([0, 0, .0030], [0, 0, 1], .0033 * k, { bezel: seat, seg: 14 })); return out;
}
/** 銀花絲：一段 S 形對卷，兩端收小珠 */
const curl2 = (cx, cy, r, m) => [K.volute(cx - m * r * .95, cy, r, r * .22, m > 0 ? 0 : PI, m * -1.15, 10), K.volute(cx + m * r * .95, cy, r, r * .22, m > 0 ? PI : 0, m * -1.15, 10)];
const P_TC = arr(5, (i) => pal(['#f0ece4', '#8a84a0'], [['#8a7a63', '#3d342b'], ['#dce0ea', '#68708a'], ['#e4e8f0', '#6a7290'], ['#f0dca4', '#8a6c3c'], ['#ffe0a0', '#a87c3c']][i], ['#cdc6e8', '#665c9c'], ['#c8a8d8', '#583074']));
function tiancan(T) {
  const s = start(P_TC, T); if (T === 0) return tiancan0(s);
  const silkC = at(T, 0, '#bcd0c6', '#93a9d6', '#a98fc6', '#ead9cb'), silk = J('linen', { c: silkC, r: .42, p: 1 }), gauze = J('linen', { c: silkC, r: .46, p: 1 }), lining = J('linen', { c: at(T, 0, '#9fb8b0', '#7f93c0', '#8d78a8', '#c9a58f'), r: .42, p: 1 }), floss = J('silk', { c: at(T, 0, '#4c8a80', '#4a66a8', '#8a4fa4', '#d0983c'), r: .38 }), sil = J('silver', { c: at(T, 0, '#ccd1d4', '#dadde0', '#e2e0e2', '#ece8e4'), r: .25 }), gold = J('gilt', { c: at(T, 0, '#d8bd84', '#e2c078', '#ecc676', '#f2cf80'), r: .24 }), orn = T > 2 ? gold : sil;
  const j1 = J('whitejade', { c: at(T, 0, '#dfe9df', '#d4e4ec', '#f0cfe0', '#fbdde6'), p: .8 }), j2 = J('whitejade', { c: at(T, 0, '#c4dccf', '#b9d2e6', '#e2a4c8', '#f2a8c4'), p: .8 }), j3 = J('whitejade', { c: '#f6eadc', p: .8 });
  const n0 = s.parts.length; glove(s, silk, { off: .0007, sg: T > 2 ? 9 : 10, mid: T > 2 ? 2 : 3, cell: T > 3 ? .0050 : T > 2 ? .0040 : .0034, crease: .00018 }); { const q = s.parts[n0].geo.attributes, P = q.position.array, u = q.uv.array, b = q.aBake.array; for (let i = 0; i < u.length / 2; i++) { b[i * 4] = 1 - (1 - b[i * 4]) * .45; u[i * 2] = Math.abs(Math.atan2(P[i * 3] - CX, P[i * 3 + 2] - CZ)) * .027; u[i * 2 + 1] = P[i * 3 + 1]; } } /* 掌面改成環繞的經緯，布紋才不會在側面斷成一塊一塊 */ points(s, silk, floss, .0013);
  /* 指側縫：外側一道細針腳；指尖絲包頭 */
  for (const n of F4) for (const i of [1, 2]) { const q = seg(n, i); put(s, K.stitches(arr(6, (k) => { const t = lerp(.14, .86, k / 5), r = fr(q, t) + .0010; return [...fq(q, q.L * t, .30 * r, .95 * r), ...new V3().addScaledVector(q.u, .3).addScaledVector(q.s, .95).toArray()]; }), { step: .0030, r: .00030, fin: floss }), q.bone); }
  const c = [CX, .0290], cz = back(...c, .0010);
  /* 手背刺繡：由腕側長出的藤，繞著蓮座開葉 */
  const vineOff = .0008, emb = (P, w, n = 12) => put(s, tape(onBack(P, vineOff, n), (t) => w * (.35 + .65 * Math.sin(PI * lerp(.12, .95, t))), .0005, { fin: floss, round: true, dark: .7, wear: .2 }));
  for (const m of [1, -1]) { emb([[CX + m * .002, .0015], [CX + m * .0125, .006], [CX + m * .0165, .018], [CX + m * .0130, .030], [CX + m * .0150, .043]], .0011, 20); for (const [x, y, a, L] of [[.0145, .0100, 1.2, .0070], [.0165, .0190, 2.3, .0062], [.0135, .0280, .5, .0062], [.0145, .0370, 1.9, .0055], [.0080, .0040, -.3, .0060]]) emb([[CX + m * x, y], [CX + m * (x + Math.sin(a) * L * .5 + .0008), y + Math.cos(a) * L * .5], [CX + m * (x + Math.sin(a) * L), y + Math.cos(a) * L]], .0026, 6); }
  /* 袖口：打褶的絲袖，織金暗紋；外罩銀花絲釧 */
  const y0 = at(T, 0, -.044, -.052, -.058, -.064), fl = at(T, 0, .006, .009, .011, .013), sleeve = cuff(s, gauze, y0, .0005, (v, a) => .0042 + fl * (1 - v) ** 2.2 + .0011 * (1 - v) * Math.cos(a * 12 + Math.sin(a * 3)), { nu: 48, nv: 7, thick: .0010, zone: (u, v) => .9 * smooth(.62, .45, v) });
  { const g = sleeve, u = g.attributes.uv.array, b = g.attributes.aB.array, W = 49; for (let i = 0; i < u.length / 2; i++) { const k = (i % W) / 48 * 4; u[i * 2] = 1 - Math.abs((k % 2) - 1) * 2; b[i * 2] = .0225; } } // 暗紋每四分之一圈對稱重複一次，不會被拉寬
  put(s, [K.sweep(arr(60, (i) => sleeve.at(i / 60, .004).slice(0, 3)), .0009, { seg: 84, rad: 4, closed: true, fin: T > 1 ? orn : floss, wear: .4 })], 'forearm'); put(s, tape(loop(.0002, .0050, 28), .0020, .0009, { fin: lining, round: true, closed: true }), 'forearm');
  const rail = (y, ex, w, f = orn) => put(s, tape(loop(y, ex, 36), w, .0012, { fin: f, round: true, closed: true }), 'forearm'), onArm = (ex) => ([a, y]) => armPt(a, y, ex); rail(-.0034, .0060, .0022); rail(T > 1 ? -.0235 : -.0125, T > 1 ? .0072 : .0062, .0024);
  if (T === 1) put(s, arr(16, (i) => X(pearl(.0014, i % 2 ? sil : j1, 7, 5), { p: armPt(i / 16 * TAU, -.0079, .0065).slice(0, 3) })), 'forearm');
  else { const N = 9; put(s, arr(N, (i) => { const a = i / N * TAU, on = onArm(.0071); return [...curl2(0, 0, .0044, i % 2 ? 1 : -1).map((V) => wire(V.map(([x, y]) => on([a + x / .031, -.0133 + y * 1.15])), .00052, { seg: 11, rad: 3, fin: orn })), ...[1, -1].map((m) => wire([[-.0088, m * .0085], [-.0044, m * .0068], [0, m * .0085]].map(([x, y]) => on([a + x / .031, -.0133 + y])), .00042, { seg: 5, rad: 3, fin: orn })), X(pearl(.0013, T > 2 ? j1 : orn, 6, 4), { p: armPt(a + PI / N, -.0133, .0075).slice(0, 3) })]; }), 'forearm'); put(s, arr(N, (i) => stud(armPt((i + .5) / N * TAU, -.0034, .0070), .0016, 'gem', .0011, 7)), 'forearm'); } // 花絲釧：兩道銀緣之間滿鋪 S 形卷絲
  if (T > 1) { const g = K.petal({ len: .019 + .0015 * T, w: .0078, cup: .18, curl: .45, tilt: .10, ridge: .0006, thick: .0011, nu: 4, nv: 5, fin: T > 2 ? j2 : j1, rim: orn }); put(s, arr(12, (i) => { const a = i / 12 * TAU, p = armPt(a, -.0240, .0076 + (i % 2) * .0010); return X(X(g, { r: [-.52 - .02 * T, 0, PI] }), { r: [0, a, 0], p: p.slice(0, 3) }); }), 'forearm');
    const sat = K.petal({ len: .036 + .002 * T, w: .0135, cup: .10, curl: .55, tilt: .06, ridge: .0007, thick: .0010, nu: 4, nv: 5, fin: gauze, rim: orn }), sat2 = K.petal({ len: .044 + .002 * T, w: .0140, cup: .08, curl: .60, tilt: .05, ridge: .0007, thick: .0010, nu: 4, nv: 4, fin: lining }), ring = (q, n, y, ex, off, fl2) => put(s, arr(n, (i) => { const a = (i + off) / n * TAU, p = armPt(a, y, ex + (i % 2) * .0009); return X(X(q, { r: [fl2, 0, PI] }), { r: [0, a, 0], p: p.slice(0, 3) }); }), 'forearm'); ring(sat2, 9, -.0262, .0072, 0, -.44 - .03 * T); ring(sat, 9, -.0250, .0086, .5, -.62 - .03 * T); } // 玉瓣底下再襯兩層綾瓣，一層長一層短，往手肘方向散開成蓮
  /* 指環、指鏈 */
  for (const n of F4) { const q = seg(n, 1), m = q.L * .52, P = ringPts(q, m, .0012, 14); put(s, tape(P, .0024, .0008, { fin: orn, round: true, closed: true }), q.bone); if (T > 1) put(s, stud([...fq(q, m, fr(q, .52) + .0022), q.u.x, q.u.y, q.u.z], .0021, 'gem', .0015, 8), q.bone), put(s, tape(arr(9, (k) => { const a = k / 8 * TAU, z = fr(q, .52) + .0022; return [...fq(q, m + Math.cos(a) * .0023, z, Math.sin(a) * .0023), q.u.x, q.u.y, q.u.z]; }), .0009, .0008, { fin: orn, round: true, closed: true }), q.bone); }
  { const q = seg('thumb', 2); put(s, tape(ringPts(q, q.L * .45, .0012, 14), .0026, .0008, { fin: orn, round: true, closed: true }), q.bone); }
  if (T === 1) {
    /* 含苞蓮：四瓣抱合的玉蕾、銀萼、銀梗連到腕釧，梗旁兩片小葉 */
    const bud = K.petal({ len: .0215, w: .0074, cup: .62, curl: -.50, tilt: .22, ridge: .0005, thick: .0012, nu: 7, nv: 8, fin: j1, rim: j2 }), p = back(CX, .0225, .0022), leaf = K.petal({ len: .0145, w: .0048, cup: .2, curl: .3, tilt: .06, ridge: .0009, thick: .0010, nu: 6, nv: 7, fin: sil }), sep = K.petal({ len: .0085, w: .0032, cup: .4, curl: .5, tilt: .26, thick: .0010, nu: 4, nv: 5, fin: sil });
    for (const [a, z, k] of [[.36, 0, .92], [-.36, 0, .92], [.13, .0010, 1], [-.13, .0014, .96]]) put(s, stick(X(bud, { r: [0, 0, -a], s: k, p: [Math.sin(a) * .002, 0, z] }), p)); for (const a of [-.75, -.25, .25, .75]) put(s, stick(X(sep, { r: [0, 0, -a], p: [0, -.0012, .0022 - Math.abs(a) * .0012] }), p)); put(s, stick(X(pearl(.0030, sil, 12, 8), { s: [1, .8, .8], p: [0, -.0012, .0016] }), p));
    put(s, wire(onBack([[CX, .0215], [CX + .0010, .012], [CX - .0008, .0005]], .0020, 8), .0011, { seg: 10, rad: 6, fin: sil })); for (const m of [1, -1]) put(s, stick(X(leaf, { r: [0, 0, -m * 1.05] }), back(CX + m * .0006, .0095, .0020)));
    for (const m of [1, -1]) for (const [x, y, r, t] of [[.0128, .0245, .0042, -1.2], [.0085, .0110, .0030, 1.2]]) put(s, wire(onBack(K.volute(CX + m * x, y, r, r * .2, m > 0 ? PI * .8 : PI * .2, m * t, 14), .0014), .00050, { seg: 14, rad: 4, fin: sil }));
    for (const n of F4) { const j = HAND[n].j[0], C = onBack([[CX + (j[0] - CX) * .18, .0405], [CX + (j[0] - CX) * .7, .0480], [j[0], j[1] - .003]], .0016, 6); put(s, chain(C, sil, { pitch: .0034 })); put(s, X(pearl(.0016, j1, 8, 6), { p: C[6].slice(0, 3) })); } put(s, wire(onBack([[CX - .0065, .0400], [CX, .0418], [CX + .0065, .0405]], .0016, 6), .0006, { seg: 8, rad: 4, fin: sil }));
    return finish(s, .14, .030);
  }
  /* 花絲座與盛蓮 */
  const k = at(T, 0, 0, .92, 1.04, 1.12), up = [0, 1, 0]; put(s, stick(turn([[.0072 * k, -.0016], [.0072 * k, .0010], [.0050 * k, .0016], [0, .0016]], 18, orn).rotateX(PI / 2), cz)); put(s, arr(8, (i) => { const a = i / 8 * TAU + PI / 8, V = K.volute(0, .0150 * k, .0042 * k, .0010, -PI / 2, i % 2 ? 1.1 : -1.1, 12).map(([x, y]) => { const C1 = Math.cos(a), S1 = Math.sin(a); return [CX + x * C1 + y * S1, c[1] - x * S1 + y * C1]; }); return wire(onBack(V, .0014), .00046, { seg: 12, rad: 4, fin: orn }); }));
  put(s, bloom(k, { outer: j1, inner: T > 2 ? j2 : j1, seat: orn, gold, third: T > 2 ? j3 : null }).map((g) => stick(g, cz, up, 1, .0008)));
  /* 指鏈：蓮座 → 指根珠 → 指環；腕側兩條垂到花絲釧，拇指一條 */
  for (const n of F4) { const j = HAND[n].j[0], q = seg(n, 1), dx = j[0] - CX, C = onBack([[CX + dx * .38, .0410 - Math.abs(dx) * .10], [CX + dx * .72, .0490 - Math.abs(dx) * .12], [j[0], j[1] - .0025]], .0018, 6); put(s, chain(C, orn)); put(s, X(pearl(.0017, j1, 8, 6), { p: C[6].slice(0, 3) })); put(s, chain([.02, .20, .42].map((t) => [...fq(q, q.L * t, fr(q, t) + .0026 - .0004 * t), q.u.x, q.u.y, q.u.z]), orn), q.bone); }
  for (const m of [1, -1]) put(s, chain(onBack([[CX + m * .0075, .0170], [CX + m * .0125, .0085], [CX + m * .0115, .0005]], .0020, 6), orn)); { const C = arr(6, (i) => { const t = i / 5; return plateAt(lerp(.72, 1.18, t), lerp(.0310, .0345, t), .0016); }); put(s, chain(C, orn)); }
  /* 護甲套：花絲長甲，根部一圈銀緣、甲面盤絲 */
  for (const n of T > 2 ? ['ring', 'pinky', 'index', 'thumb'] : ['ring', 'pinky']) { const q = seg(n, 3), L = .0165 + .0045 * T, R = (t) => lerp(q.r0 + .0014, .0005, Math.pow(t, 1.25)), C = (t) => fq(q, q.L * .18 + t * (q.L * .82 + L), .0004 + .0022 * t - .0065 * t * t * t), P = (a, t, o = 0) => { const m = C(t), r = R(t) + o; return [m[0] + (q.u.x * Math.cos(a) + q.s.x * Math.sin(a)) * r, m[1] + (q.u.y * Math.cos(a) + q.s.y * Math.sin(a)) * r, m[2] + (q.u.z * Math.cos(a) + q.s.z * Math.sin(a)) * r]; };
    put(s, net(arr(9, (j) => arr(11, (i) => P(i / 10 * TAU, j / 8))), orn, { closed: true, U: (j, i) => i * .003, V: (j) => j * .004, ao: (j) => (j ? .9 : .6), wear: (j) => (j > 6 ? .6 : .15) }), q.bone); put(s, [wire(arr(12, (i) => P(i / 12 * TAU, .01, .0003)), .0008, { seg: 14, rad: 5, closed: true, fin: orn, wear: .7 }), wire(arr(12, (i) => P(i / 12 * TAU, .34, .0002)), .0005, { seg: 14, rad: 4, closed: true, fin: orn }), ...[1, -1].map((m) => wire(arr(16, (i) => { const t = i / 15; return P(m * (1.25 * Math.sin(t * PI * 2.5) + .1), lerp(.06, .88, t), .0002); }), .00036, { seg: 20, rad: 3, fin: T > 2 ? sil : gold }))], q.bone); put(s, stud([...P(0, .17, .0004), q.u.x, q.u.y, q.u.z], .0017, 'gem', .0012, 7), q.bone); }
  if (T > 2) {
    /* 靈甲：指背一片尖瓣薄甲，嵌絲收邊；指根綴玉鈕 */
    for (const n of F4) { const g = fplate(s, n, 2, orn, { t0: .14, t1: .80, hw: .0052, h: .0012, th: .0009, keel: .0010, point: .30, arc: 1.05, nu: 7, nv: 6 }); put(s, K.strip(g.at, [[.12, .85], [.34, .45], [.5, .16], [.66, .45], [.88, .85]], { w: .0004, groove: .0003, fin: sil, seg: 10 }), n + 2); const q = seg(n, 1), z = [q.u.x, q.u.y, q.u.z]; put(s, stick(turn([[.0024, -.0008], [.0023, .0006], [0, .0014]], 7, j2).rotateX(PI / 2), [...fq(q, q.L * .78, fr(q, .78) + .0013), ...z]), q.bone); }
    /* 披帛：兩道薄綾由腕側飄起，銀絲滾邊 */
    for (const m of [1, -1]) { const path = kit.curve([[.030, -.026, -.004], [.056, -.040, .004], [.078, -.004, -.014], [.062, .052, -.026], [.074, .100, -.016], [.060, .140 + .012 * (T - 3), -.006]].map(([x, y, z]) => [m * x * (m > 0 ? .84 : 1), y, z])), wd = (t) => .0100 * Math.sin(PI * lerp(.05, .95, t)) + .0008, side = (t) => new V3(1, -.3 * m, .5 * Math.sin(t * 5)).normalize(), pt = (t, x) => { const p = path(t), d = side(t); return [p.x + d.x * wd(t) * x, p.y + d.y * wd(t) * x, p.z + d.z * wd(t) * x + .0022 * Math.sin(x * 5 + t * 9)]; }, an = { p: [0, 0, 0], bob: .005, ph: m, rock: .04 * m }; put(s, net(arr(25, (j) => arr(7, (i) => pt(j / 24, i / 3 - 1))), 'gem', {}), 'hand', an, 'crystal'); put(s, [1, -1].map((x) => wire(arr(20, (j) => pt(j / 19, x)), .00055, { seg: 34, rad: 3, fin: orn })), 'hand', an); }
  }
  /* 浮花 */
  { const n = at(T, 0, 0, 3, 4, 4), r = kit.rng(7); for (let i = 0; i < n; i++) { const L = .015 + .004 * r(), g = X(K.petal({ len: L, w: .0056, cup: .6, curl: .5, tilt: -.2, ridge: .0003, thick: .0009, nu: 4, nv: 5, fin: i % 2 ? j2 : j1 }), { p: [0, -L / 2, 0] }); put(s, g, 'hand', { p: [0, -.01 + (i / n) * .145 + .012 * r(), 0], orbit: [.050 + .012 * r() + .003 * T, i * 2.4, .45 + .2 * r()], bob: .008, ph: i }); } }
  if (T >= 4) {
    /* 腕後蓮輪：套在腕上、立在手後，手像從蓮心裡伸出來。外層透光大瓣、內層玉瓣，中間一圈銀絲與珠 */
    const an = { p: [.002, -.016, -.002], tilt: .36, spin: .25 }, lay = (l) => X(K.join(l), { r: [-PI / 2, 0, 0] }), A = (g, n, r0, off, z = 0) => arr(n, (i) => { const a = (i + off) / n * TAU; return X(g, { r: [0, 0, -a], p: [Math.sin(a) * r0, Math.cos(a) * r0, z] }); });
    put(s, lay(A(K.petal({ len: .056, w: .0150, cup: .16, curl: .3, tilt: .03, ridge: .0008, thick: .0012, nu: 4, nv: 6, fin: 'gem' }), 10, .044, 0)), 'hand', an, 'crystal');
    put(s, lay([...A(K.petal({ len: .030, w: .0092, cup: .28, curl: .35, tilt: .08, ridge: .0006, thick: .0013, nu: 4, nv: 5, fin: j2, rim: orn }), 10, .050, .5, .002), K.ring(.0480, .0014, { seg: 48, rad: 5, fin: orn }), K.ring(.0400, .0008, { seg: 44, rad: 4, fin: sil }), ...arr(20, (i) => { const a = i / 20 * TAU; return X(pearl(i % 2 ? .0018 : .0028, i % 2 ? orn : j3, 6, 4), { p: [Math.sin(a) * .0480, Math.cos(a) * .0480, .0012] }); }), ...arr(20, (i) => { const a = i / 20 * TAU, V = K.volute(0, .0440, .0024, .0006, -PI / 2, i % 2 ? .9 : -.9, 8).map(([x, y]) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a), 0]); return wire(V, .0005, { seg: 8, rad: 3, fin: sil }); })]), 'hand', an);
    const ds = [K.loft({ prof: [[0, -.0088], [.0044, -.0010], [.0038, .0030], [0, .0088]], seg: 8, bevel: .0002, fin: 'gem' }), X(K.ring(.0050, .0006, { seg: 18, rad: 4, fin: orn }), { r: [PI / 2, 0, 0] })]; put(s, K.join(ds), 'hand', { p: [CX, .178, -.012], bob: .006, spin: 1.1 });
  }
  return finish(s, at(T, 0, 0, .148, .156, .175), .032 + .002 * T);
}
/** 凡階：素麻布條纏手，露出指尖；腕上紮緊，尾端打結 */
function tiancan0(s) {
  const cloth = J('linen', { c: '#b8a985' }), strip = J('linen', { c: '#cdc09c' }), strip2 = J('linen', { c: '#c2b48f' }), cord = J('hemp', { c: '#8f7a56' });
  glove(s, cloth, { off: .0004, half: .50, sg: 10, mid: 3, cell: .0038, hem: null, crease: 0 }); const band = { dark: .40, wear: .35 };
  for (const n of FN) { const q = seg(n, n === 'thumb' ? 2 : 1), P = (m0, m1, turns, o) => arr(Math.round(turns * 11) + 1, (i) => { const t = i / Math.round(turns * 11), a = t * turns * TAU + .8, m = lerp(m0, m1, t), r = fr(q, m / q.L) + .0009 + o * t, c = Math.cos(a), sn = Math.sin(a); return [...fq(q, m, c * r, sn * r), ...new V3().addScaledVector(q.u, c).addScaledVector(q.s, sn).toArray()]; }); put(s, tape(P(q.L * .10, q.L * (n === 'thumb' ? .46 : .54), 2.6, .0006), .0066, .0008, { fin: strip, ...band }), q.bone); }
  /* 八字纏：三道布條由腕側斜過手背、繞過掌心再斜回，後一道壓前一道 */
  for (let k = 0; k < 3; k++) { const o = k * .0068, z = k * .0007; put(s, tape(lace([[-125, -.001 + o, z], [-70, .007 + o, z], [-14, .021 + o * .75, z], [30, .036 + o * .35, z], [74, .0465 + o * .12, z], [128, .0480 - o * .15, z], [180, .0455 - o * .35, z], [232, .0420 - o * .55, z], [274, .0370 - o * .8, z], [318, .0290 - o * .8, z + .0008], [356, .0180 - o * .7, z + .0012], [400, .0070 - o * .5, z + .0008], [436, .0010 - o * .1, z]], 50, .0024), .0112, .0009, { fin: k % 2 ? strip2 : strip, ...band })); }
  put(s, tape(lace([[-100, .046, .0024], [-50, .0485, .0024], [0, .0535, .0026], [45, .0520, .0026], [90, .0480, .0022], [150, .0470, .0022], [200, .0450, .0022], [262, .0450, .0024]], 34, .0020), .0100, .0009, { fin: strip2, ...band })); // 指根再橫壓一道
  const H = { y0: -.043, y1: .0065, at: (a, y, o) => armPt(a, y + .0012 * Math.sin(a * 2 + y * 300), .0042 + o), rx: () => .028, rz: () => .028 }; cuff(s, cloth, -.0415, .003, .0016, { nu: 20, nv: 3 }); put(s, K.spiral(H, { w: .0125, t: .0010, pitch: .0074, lap: .32, seg: 20, prof: 4, fin: strip }), 'forearm');
  for (const y of [-.0320, -.0296]) put(s, wire(loop(y, .0064, 20, .0004), .0010, { seg: 40, rad: 5, fin: cord }), 'forearm'); const kp = armPt(.65, -.0308, .0076); put(s, [stud(kp, .0030, cord, .0026, 8), tape([kp, armPt(.52, -.040, .0072), armPt(.60, -.050, .0066), armPt(.50, -.060, .0072)], (t) => .0064 * (1 - .15 * t), .0007, { fin: strip }), tape([kp, armPt(.86, -.038, .0076), armPt(.92, -.046, .0068), armPt(.86, -.054, .0076)], .0058, .0007, { fin: strip2 })], 'forearm'); // 打結、兩條布尾
  return finish(s, .14, .027);
}

export const WEAPONS = {
  jingang: { cat: 'quan', name: '金剛', kind: '金剛拳套', steps: ['皮繩纏手、鐵指扣', '銅甲指錘、護臂', '手背金剛杵、蓮葉護臂', '護翼、浮空雙杵', '背輪常轉、念珠護腕'], fxScale: 0.22, surf: 0, pic: 'M9 72L13 53L10 42L10 28L12 17L15 27L18 14L21 26L24 14L27 27L30 18L32 29V42L27 53L31 72ZM13 53H27M11 64H29M26 40A6 6 0 1 1 14 40A6 6 0 1 1 26 40M20 30V50M10 40H30', design: jingang },
  hupo: { cat: 'quan', name: '虎魄', kind: '虎魄爪', steps: ['皮掌鐵爪', '銅甲爪痕、獸毛', '虎首護手、琥珀睛', '指根背爪、浮空獠牙', '爪影成輪、虎魄懸空'], fxScale: 0.22, surf: 0, pic: 'M13 70L13 50L10 40L12 34M28 70L27 50L31 40L30 34M12 34Q8 20 14 8Q13 20 17 30Q16 14 22 4Q20 18 23 29Q25 14 32 8Q27 20 30 34M10 42L4 36M16 46L20 52L25 46M13 56H27', design: hupo },
  tiancan: { cat: 'quan', name: '天蠶', kind: '天蠶靈手', steps: ['素麻纏手半指', '素絲全套、含苞蓮', '指鏈盛蓮、浮花', '重瓣蓮、披帛靈甲', '蓮輪映背、落英成陣'], fxScale: 0.22, surf: 1, pic: 'M15 72L15 54L11 44L9 32Q11 29 13 33L15 41L14 16Q16 13 18 16L18 34L19 11Q21 8 23 11L23 34L25 15Q27 12 28 16L27 37L30 24Q33 22 32 27L29 46L26 54L26 72M15 57H26M21 38Q17 43 21 49Q25 43 21 38M21 49Q15 49 14 43M21 49Q27 49 28 43', design: tiancan },
};
