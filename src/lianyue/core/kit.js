// 幾何工具。所有函式回傳帶 position/normal/uv 的 indexed BufferGeometry（公尺、靜止世界座標）。
import * as GX from '../gl/index.js';
import { mergeGeometries, mergeVertices } from '../gl/index.js';
import { grad, project } from './anatomy.js';
const V3 = GX.Vector3; export const v3 = (a) => (a.isVector3 ? a.clone() : new V3(...a));
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerpA = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** 可重現亂數 */
export function rng(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** 平滑曲線（centripetal Catmull-Rom）→ 取樣函式 t∈[0,1]（弧長均勻）→ Vector3 */
export function curve(points, closed = false) { const c = new GX.CatmullRomCurve3(points.map(v3), closed, 'centripetal'); c.arcLengthDivisions = 400; const f = (t) => c.getPointAt(clamp(t)); f.curve = c; f.tangent = (t) => c.getTangentAt(clamp(t)); f.len = () => c.getLength(); return f; }
/** 一維控制點插值：keys [[t,v],...] 平滑 */
export const ease = (keys) => (t) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], smooth(keys[i - 1][0], keys[i][0], t)); return keys[keys.length - 1][1]; };

function build(pos, uv, idx, nrm, tan) { const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(uv, 2)); g.setIndex(idx); if (nrm) g.setAttribute('normal', new GX.Float32BufferAttribute(nrm, 3)); else { g.computeVertexNormals(); } if (tan) g.setAttribute('aTan', new GX.Float32BufferAttribute(tan, 3)); return g; }
/** 參數曲面 f(u,v)->[x,y,z]|Vector3，u,v∈[0,1]。正面 = dP/du × dP/dv 朝向。closedU: u 首尾接縫法線縫合。 uv=(u,v) */
export function grid(f, nu, nv, { closedU = false, flip = false, uvRect = [0, 0, 1, 1] } = {}) {
  const pos = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); const q = p.isVector3 ? [p.x, p.y, p.z] : p; pos.push(...q); uv.push(lerp(uvRect[0], uvRect[2], u), lerp(uvRect[1], uvRect[3], v)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); }
  const g = build(pos, uv, idx); if (closedU) { const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, n = new V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); } } return g;
}
/** 布片（封閉薄殼，外描邊正確）。f(u,v) = 中層曲面點，正面 = dP/du × dP/dv。
 *  正面 uv 對應貼圖左半 [0..0.5]，背面(內襯) 對應右半 [0.5..1]（背面 u 不鏡射：同一 u 位置 → 0.5+u*0.5）。thickness 公尺（可為 fn(u,v)）。closedU 用於裙筒/袖筒。
 *  f 需在邊界外不被呼叫。 skin 函式收到的 uv 是貼圖 uv，用 kit.shellUV(uv) 還原 (u,v)。 */
export function shell(f, nu, nv, { thickness = 0.0024, closedU = false, flip = false } = {}) {
  const P = [], T = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(v3(f(i / nu, j / nv)));
  const at = (i, j) => P[clamp(j, 0, nv) * (nu + 1) + (closedU ? ((i % nu) + nu) % nu : clamp(i, 0, nu))], N = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const n = at(i + 1, j).clone().sub(at(i - 1, j)).cross(at(i, j + 1).clone().sub(at(i, j - 1))); if (n.lengthSq() < 1e-16) n.set(0, 0, 1); n.normalize(); if (flip) n.negate(); N.push(n); T.push(typeof thickness === 'function' ? thickness(i / nu, j / nv) : thickness); }
  const pos = [], nor = [], uv = [], idx = [], W = nu + 1, M = W * (nv + 1);
  for (const s of [1, -1]) for (let k = 0; k < M; k++) { const p = P[k].clone().addScaledVector(N[k], s * T[k] / 2), n = N[k]; pos.push(p.x, p.y, p.z); nor.push(n.x * s, n.y * s, n.z * s); const u = (k % W) / nu, v = Math.floor(k / W) / nv; uv.push(s > 0 ? u * 0.5 : 0.5 + u * 0.5, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; const F = (x, y, z, w) => idx.push(x, y, z, y, w, z), R = (x, y, z, w) => idx.push(x, z, y, y, z, w); (flip ? R : F)(a, b, c, d); (flip ? F : R)(M + a, M + b, M + c, M + d); }
  // 邊緣封口（共用頂點位置，正面 uv → 邊線取正面邊緣顏色）
  const rim = (list, inv) => { for (let q = 0; q < list.length - 1; q++) { const [a, b] = [list[q], list[q + 1]], o = pos.length / 3; for (const k of [a, b, M + a, M + b]) { pos.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]); const kk = k >= M ? k - M : k; uv.push(uv[kk * 2], uv[kk * 2 + 1]); } const e = P[b].clone().sub(P[a]).cross(N[a]).normalize().multiplyScalar(inv ? -1 : 1); for (let z = 0; z < 4; z++) nor.push(e.x, e.y, e.z); inv ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } };
  const row = (j) => Array.from({ length: W }, (_, i) => j * W + i), colm = (i) => Array.from({ length: nv + 1 }, (_, j) => j * W + i);
  rim(row(0), flip); rim(row(nv), !flip); if (!closedU) { rim(colm(0), !flip); rim(colm(nu), flip); }
  return build(pos, uv, idx, nor);
}
export const shellUV = (uv) => [uv[0] <= 0.5 ? uv[0] * 2 : (uv[0] - 0.5) * 2, uv[1]];

/** 沿路徑的管/放樣。path: 點陣列或 curve()；radius: 數字|fn(t)|fn(t)->[rx,ry]；up: 截面 y 軸參考方向 [x,y,z] 或 fn(t,p)；
 *  section(a∈[0,1],t)->[x,y] 單位截面（預設圓，逆時針）；cap: 封口。uv=(a,t)。帶 aTan（沿路徑） */
export function tube(path, radius, { segs = 32, radial = 10, up = [0, 1, 0], section = null, cap = true, closed = false, twist = null, tRange = [0, 1] } = {}) {
  const c = typeof path === 'function' ? path : curve(path, closed), pos = [], uv = [], idx = [], tan = []; const cen = []; let pB = null;
  for (let j = 0; j <= segs; j++) {
    const t = lerp(tRange[0], tRange[1], j / segs), p = c(t), T = c.tangent(t).normalize(); let U = v3(typeof up === 'function' ? up(t, p) : up); let B = U.clone().cross(T); if (B.lengthSq() < 1e-8) B = pB ? pB.clone() : new V3(1, 0, 0).cross(T); B.normalize(); U = T.clone().cross(B).normalize(); pB = B; if (twist) { const a = twist(t); B.applyAxisAngle(T, a); U.applyAxisAngle(T, a); }
    let r = typeof radius === 'function' ? radius(t) : radius; if (typeof r === 'number') r = [r, r]; cen.push([p, T]);
    for (let i = 0; i <= radial; i++) { const a = i / radial; const s = section ? section(a, t) : [Math.cos(a * 6.283185307), Math.sin(a * 6.283185307)]; const q = p.clone().addScaledVector(B, s[0] * r[0]).addScaledVector(U, s[1] * r[1]); pos.push(q.x, q.y, q.z); uv.push(a, t); tan.push(T.x, T.y, T.z); }
  }
  const W = radial + 1; for (let j = 0; j < segs; j++) for (let i = 0; i < radial; i++) { const a = j * W + i, b = a + 1, d = a + W, e = d + 1; idx.push(a, b, d, b, e, d); }
  const g = build(pos, uv, idx, null, tan), N = g.attributes.normal; for (let j = 0; j <= segs; j++) { const a = j * W, b = a + radial, n = new V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)); if (n.lengthSq() > 0) n.normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  if (!cap || closed) return g; const parts = [g]; for (const [j, s] of [[0, -1], [segs, 1]]) { const P = [], U = [], I = [], T = []; const [c0, t0] = cen[j]; const nn = t0.clone().multiplyScalar(s), Nn = []; P.push(c0.x, c0.y, c0.z); U.push(0.5, j / segs); T.push(t0.x, t0.y, t0.z); Nn.push(nn.x, nn.y, nn.z); for (let i = 0; i <= radial; i++) { const k = (j * W + i) * 3; P.push(pos[k], pos[k + 1], pos[k + 2]); U.push(i / radial, j / segs); T.push(t0.x, t0.y, t0.z); Nn.push(nn.x, nn.y, nn.z); if (i) s > 0 ? I.push(0, i, i + 1) : I.push(0, i + 1, i); } parts.push(build(P, U, I, Nn, T)); } return merge(parts);
}
/** 髮束：扁透鏡截面、兩端收尖。width/thick 為半寬半厚 fn(t) 或數字；out: 朝外方向 fn(t,p)->[x,y,z]（通常 = 點 - 頭中心）。ridge 0..1 中央稜線；uv=(a,t)；帶 aTan。 */
export function strand(points, { width, thick, out, segs = 28, radial = 10, ridge = 0.25, sharp = 1.0, twist = null, tRange = [0, 1] } = {}) {
  const w = typeof width === 'function' ? width : () => width, h = typeof thick === 'function' ? thick : () => thick;
  const sec = (a) => { const q = a * 6.283185307, x = Math.cos(q), y = Math.sin(q); return [x, Math.sign(y) * Math.pow(Math.abs(y), sharp) * (1 + (y > 0 ? ridge * (1 - Math.abs(x)) : 0))]; };
  return tube(points, (t) => [Math.max(w(t), 1e-5), Math.max(h(t), 1e-5)], { segs, radial, up: out || [0, 0, 1], section: sec, cap: false, twist, tRange });
}
/** 緞帶：路徑 + 寬度方向，封閉薄殼（uv 規則同 shell：v 沿長度、u 橫向）。side: 寬度方向 [x,y,z] 或 fn(t)；width 半寬 fn(t)；bulge 橫向隆起量 */
export function ribbon(path, side, width, { segs = 24, nu = 4, thickness = 0.002, bulge = 0, flip = false } = {}) {
  const c = typeof path === 'function' ? path : curve(path), w = typeof width === 'function' ? width : () => width, S = typeof side === 'function' ? side : () => side;
  return shell((u, v) => { const p = c(v), s = v3(S(v)).normalize(), T = c.tangent(v), n = s.clone().cross(T).normalize(), x = u * 2 - 1; return p.addScaledVector(s, x * w(v)).addScaledVector(n, bulge * (1 - x * x)); }, nu, segs, { thickness, flip });
}
/** 旋轉體：profile [[r,y],...]（由下往上），中心 c，軸朝 +Y。 */
export function lathe(profile, c = [0, 0, 0], segs = 20) { const g = new GX.LatheGeometry(profile.map((p) => new GX.Vector2(Math.max(p[0], 1e-5), p[1])), segs); g.translate(...c); return g; }
/** 2D 形狀 → 有倒角的立體片。shape: [[x,y],...] 或 GX.Shape（可含 holes）。結果置於 XY 平面、朝 +Z，中心厚度在 z=0。 */
export function plate(shape, depth = 0.004, bevel = 0.0012, { steps = 1, curveSegments = 10, bevelSegments = 2 } = {}) { const s = Array.isArray(shape) ? new GX.Shape(shape.map((p) => new GX.Vector2(...p))) : shape; const g = new GX.ExtrudeGeometry(s, { depth: Math.max(depth - 2 * bevel, 1e-4), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments, steps, curveSegments }); g.translate(0, 0, -Math.max(depth - 2 * bevel, 1e-4) / 2); return smoothCrease(g, 0.75); }
/** 依夾角平滑法線（弧度閾值） */
export function smoothCrease(g, ang = 0.8) { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, n = P.count, map = new Map(), fn = []; const a = new V3(), b = new V3(), c = new V3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); const f = b.clone().sub(a).cross(c.clone().sub(a)); const ar = f.length(); if (ar > 0) f.divideScalar(ar); f.w = ar; fn.push(f); } const key = (i) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`; for (let i = 0; i < n; i++) { const k = key(i); if (!map.has(k)) map.set(k, []); map.get(k).push((i / 3) | 0); } const N = new Float32Array(n * 3), cs = Math.cos(ang); for (let i = 0; i < n; i++) { const f = fn[(i / 3) | 0], s = new V3(); for (const j of map.get(key(i))) if (fn[j].dot(f) > cs) s.addScaledVector(fn[j], fn[j].w); if (s.lengthSq() < 1e-20) s.copy(f); s.normalize(); N.set([s.x, s.y, s.z], i * 3); } g.setAttribute('normal', new GX.BufferAttribute(N, 3)); return mergeVertices(g, 1e-6); }
/** SDF → 網格（surface nets），頂點投影到等值面、法線取梯度。b=[[x0,y0,z0],[x1,y1,z1]]，cell 公尺。uv 預設 = 正視平面 (x,y) 正規化。適合手掌、肩膀等有機形。 */
function* sdf(f, b, cell = 0.004, { iso = 0, uvOf = null, normalEps = 6e-4 } = {}) {
  const [lo, hi] = b, n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++, yield) for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; ) { const s = f([lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell]) - iso; val[id(i, j, k)] = s; const skip = Math.min(nx - i - 1, Math.floor(Math.abs(s) * 0.4 / cell) - 1); if (skip > 0) { for (let q = 1; q <= skip; q++) val[id(i + q, j, k)] = s; i += skip + 1; } else i++; } }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], uv = [], idx = [];
  for (let k = 0; k < nz - 1; k++, yield) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0, c = 0, sx = 0, sy = 0, sz = 0; const v = []; for (let q = 0; q < 8; q++) { v[q] = val[id(i + (q & 1), j + ((q >> 1) & 1), k + ((q >> 2) & 1))]; if (v[q] < 0) m++; } if (m === 0 || m === 8) continue; for (const [a, d] of EDGES) if (v[a] < 0 !== v[d] < 0) { const t = v[a] / (v[a] - v[d]); sx += lerp(a & 1, d & 1, t); sy += lerp((a >> 1) & 1, (d >> 1) & 1, t); sz += lerp((a >> 2) & 1, (d >> 2) & 1, t); c++; } const p = [lo[0] + (i + sx / c) * cell, lo[1] + (j + sy / c) * cell, lo[2] + (k + sz / c) * cell], q = project(p, iso, f, 4); vid[id(i, j, k)] = pos.length / 3; const nn = grad(f, q.p, normalEps).n; pos.push(...q.p); nor.push(...nn); uv.push(...(uvOf ? uvOf(q.p, nn) : [(q.p[0] - lo[0]) / (hi[0] - lo[0]), (q.p[1] - lo[1]) / (hi[1] - lo[1])])); }
  const quad = (a, b2, c, d, fl) => { if (a < 0 || b2 < 0 || c < 0 || d < 0) return; fl ? idx.push(a, b2, c, a, c, d) : idx.push(a, c, b2, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = val[id(i, j, k)] < 0; if (s !== val[id(i + 1, j, k)] < 0) quad(vid[id(i, j - 1, k - 1)], vid[id(i, j, k - 1)], vid[id(i, j, k)], vid[id(i, j - 1, k)], s); if (s !== val[id(i, j + 1, k)] < 0) quad(vid[id(i - 1, j, k - 1)], vid[id(i - 1, j, k)], vid[id(i, j, k)], vid[id(i, j, k - 1)], s); if (s !== val[id(i, j, k + 1)] < 0) quad(vid[id(i - 1, j - 1, k)], vid[id(i, j - 1, k)], vid[id(i, j, k)], vid[id(i - 1, j, k)], s); }
  return build(pos, uv, idx, nor);
}
export function fromSDF(...a) { const g = sdf(...a); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** 同 fromSDF，但一層一層做，中間讓出畫面 */
export async function fromSDFLazy(rest, ...a) { const g = sdf(...a); for (;;) { const r = g.next(); if (r.done) return r.value; await rest(); } }
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
/** 合併（補齊屬性） */
export function merge(gs) { gs = gs.filter(Boolean).map((g) => (g.index ? g : (() => { const q = g.clone(); q.setIndex([...Array(q.attributes.position.count).keys()]); return q; })())); const names = new Set(gs.flatMap((g) => Object.keys(g.attributes))); for (const g of gs) for (const k of names) if (!g.attributes[k]) { const s = k === 'uv' ? 2 : 3, n = g.attributes.position.count, a = new Float32Array(n * s); if (k === 'aTan') for (let i = 0; i < n; i++) a[i * 3 + 1] = 1; if (k === 'color') a.fill(1); g.setAttribute(k, new GX.BufferAttribute(a, s)); } for (const g of gs) g.morphAttributes = {}; return mergeGeometries(gs); }
/** 左右鏡射（翻轉繞序）。配合 mirrorSkin 使用 */
export function mirrorX(g0) { const g = g0.clone(); for (const k of ['position', 'normal', 'aTan']) { const a = g.attributes[k]; if (a) for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); } if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); const I = g.index; for (let i = 0; i < I.count; i += 3) { const t = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, t); } return g; }
export const swapLR = (n) => (n.startsWith('L_') ? 'R_' + n.slice(2) : n.startsWith('R_') ? 'L_' + n.slice(2) : n);
/** 把針對 +X 側寫的 skin 函式轉成 -X 側；chainMap 可把左鏈骨名換成右鏈 */
export const mirrorSkin = (f, rename = swapLR) => (typeof f === 'string' ? rename(f) : (p, i, uv) => f([-p[0], p[1], p[2]], i, uv).map(([b, w]) => [rename(b), w]));
/** 變換 */
export function xf(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1, order = 'XYZ', q = null } = {}) { const S = typeof s === 'number' ? [s, s, s] : s; g = g.clone(); g.applyMatrix4(new GX.Matrix4().compose(new V3(...p), q || new GX.Quaternion().setFromEuler(new GX.Euler(...r, order)), new V3(...S))); if (g.attributes.aTan) g.attributes.aTan.applyMatrix4(new GX.Matrix4().makeRotationFromEuler(new GX.Euler(...r, order))); return g; }
/** 把 XY 平面、朝 +Z 的幾何貼到表面點：p 位置、n 法線、up 參考上方向 */
export function place(g, p, n, up = [0, 1, 0], s = 1) { const z = v3(n).normalize(), x = v3(up).cross(z).normalize(), y = z.clone().cross(x); const m = new GX.Matrix4().makeBasis(x, y, z).scale(new V3(s, s, s)); m.setPosition(v3(p)); g = g.clone(); g.applyMatrix4(m); return g; }
/** 滾邊/金線：沿表面折線 pts（[{p,n}] 或點+法線函式）做扁條，width 半寬、height 半高 */
export function piping(pts, width = 0.003, height = 0.0016, { segs = 0, closed = false, radial = 8, lift = 0 } = {}) { const P = pts.map((q) => v3(q.p || q)), N = pts.map((q) => (q.n ? v3(q.n) : new V3(0, 0, 1))); P.forEach((p, i) => p.addScaledVector(N[i], lift)); const c = curve(P, closed), L = P.reduce((a, p, i) => { a.push(i ? a[i - 1] + p.distanceTo(P[i - 1]) : 0); return a; }, []), tot = L[L.length - 1]; const nAt = (t) => { const d = t * (closed ? tot + P[0].distanceTo(P[P.length - 1]) : tot); let i = 0; while (i < L.length - 2 && L[i + 1] < d) i++; return N[i].clone().lerp(N[i + 1] || N[0], clamp((d - L[i]) / (L[i + 1] - L[i] || 1))); }; const w = typeof width === 'function' ? width : () => width; return tube(c, (t) => [w(t), height], { segs: segs || Math.max(12, P.length * 3), radial, up: nAt, closed, cap: !closed }); }
/** 流蘇：回傳 {knot, threads}。top 吊點，len 線束長，r 半徑 → threads uv.y: 0 上 1 下 */
export function tassel(top, len = 0.085, r = 0.0085, strands = 14) { const [x, y, z] = top, kn = lathe([[0.0001, -0.016], [r * 0.75, -0.0155], [r * 0.95, -0.012], [r * 0.7, -0.009], [r * 0.8, -0.006], [r * 0.45, -0.002], [0.0001, 0]], [x, y, z], 14); const y0 = y - 0.0145; const th = grid((u, v) => { const a = -u * 6.2831853, k = 1 + 0.10 * Math.cos(a * strands) * smooth(0, 0.25, v), R = r * lerp(0.62, 1.0, smooth(0, 0.35, v)) * lerp(1, 1.12, v) * k; return [x + Math.sin(a) * R, y0 - v * len + (v > 0.98 ? 0.0025 * Math.cos(a * strands) : 0), z + Math.cos(a) * R]; }, strands * 4, 10, { closedU: true, flip: false }); const bot = grid((u, v) => { const a = -u * 6.2831853, R = r * 1.12 * (1 - v) * (1 + 0.1 * Math.cos(a * strands)); return [x + Math.sin(a) * R, y0 - len + 0.004 * v, z + Math.cos(a) * R]; }, strands * 4, 2, { closedU: true }); return { knot: kn, threads: merge([th, bot]) }; }
export const bead = (c, r, seg = 16) => { const g = new GX.SphereGeometry(r, seg, Math.max(8, seg * 0.7 | 0)); g.translate(...c); return g; };
