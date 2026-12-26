// 揹帶與佩帶：把鞘（或皮托）真的繫在身上。
// 揹的：一條斜揹帶繞過右肩、胸前、左腰下，回到背後，鞘以兩條短革帶扣在上面；佩的：腰帶左側垂下兩條帶子吊著鞘。
// 帶子的路徑由身體裡面往外打射線，貼著「目前服裝＋目前體型」的實際布面走，再像拉緊的繩子一樣收緊；
// 蒙皮權重取自它壓著的那塊布，所以身體怎麼動都貼著，不穿進衣服。鞘側的一端跟著鞘晃，中間自然過渡。
import * as GX from '../gl/index.js';
import { fin, paint, join, loft, xf, cab, rivet } from './craft.js';
import { smooth } from '../core/kit.js';

/** 揹帶會用到的身體骨骼（槽 0 是鞘自己、槽 1 是「跟著鞘走、但以身體座標描述」） */
const BONES = ['hips', 'spine', 'chest', 'neck', 'L_shoulder', 'R_shoulder', 'L_upperArm', 'R_upperArm'], FREE = 1, FIRST = 2, hyp = (a, b, c) => Math.sqrt(a * a + b * b + c * c), V3 = GX.Vector3;
/** 斜揹帶一圈的引線：[身體裡的起點, 往外的方向]（未變形的靜止座標）。右肩 → 雙峰之間 → 左胸下緣 → 左腰 → 背後 → 右肩 */
const LOOP = [[[-.064, 1.340, -.016], [-.10, 1, -.05]], [[-.060, 1.350, -.006], [-.02, .62, 1]], [[-.044, 1.322, 0], [0, .10, 1]], [[-.014, 1.272, 0], [0, 0, 1]], [[.022, 1.205, 0], [.05, 0, 1]], [[.050, 1.160, 0], [.55, 0, 1]], [[.055, 1.136, .004], [1, 0, .15]], [[.048, 1.134, .004], [.75, 0, -1]], [[.012, 1.172, 0], [0, 0, -1]], [[-.022, 1.240, 0], [0, 0, -1]], [[-.052, 1.315, 0], [0, .05, -1]], [[-.066, 1.352, -.010], [-.05, .70, -1]]];

/** 收集揹帶可能壓到的布面：只取隨主骨架走的三角形（飄動的衣帶、頭髮、手臂不算） */
function cloth(rig, y0, y1) {
  const out = [], ok = new Map(BONES.map((n, i) => [rig.map[n].userData.index, i])); for (const o of rig.root.children) {
    if (!o.isSkinnedMesh || !o.visible || o.userData.isOutline || o.userData.isPre || o.userData.isProxy || !o.geometry.attributes.aRest) continue; const g = o.geometry, P = g.attributes.position.array, I = g.index.array, J = g.attributes.skinIndex.array, Wa = g.attributes.skinWeight, W = Wa.normalized ? Float32Array.from(Wa.array, (v) => v / 255) : Wa.array, at = (v) => { let s = 0; for (let k = 0; k < 4; k++) if (W[v * 4 + k] && ok.has(J[v * 4 + k])) s += W[v * 4 + k]; return s; };
    for (const r of g.userData.ranges || [{ part: o.userData.part, start: 0, end: g.userData.lod?.[0] ?? I.length }]) if (!/hair|head|legs/.test(r.part)) for (let i = r.start; i < r.end; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3; if (y < y0 || y > y1 || Math.abs(P[a * 3]) > .19 || Math.min(at(a), at(b), at(c)) < .7) continue; out.push({ lo: Math.min(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]), hi: Math.max(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1]), a: [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], e: [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]], f: [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]], v: [a, b, c], J, W }); } }
  out.ok = ok; return out;
}
/** 由 o 往 d 打出去，取最外面的布面：{ r, w }；w 為八根骨骼的權重 */
function cast(T, o, d, far = .26) {
  let best = 0, hit = null, bu = 0, bv = 0; const y0 = Math.min(o[1], o[1] + d[1] * far), y1 = Math.max(o[1], o[1] + d[1] * far); for (const t of T) { if (t.hi < y0 || t.lo > y1) continue; const { a, e, f } = t, px = d[1] * f[2] - d[2] * f[1], py = d[2] * f[0] - d[0] * f[2], pz = d[0] * f[1] - d[1] * f[0], D = e[0] * px + e[1] * py + e[2] * pz; if (D < 1e-12 && D > -1e-12) continue; const sx = o[0] - a[0], sy = o[1] - a[1], sz = o[2] - a[2], u = (sx * px + sy * py + sz * pz) / D; if (u < 0 || u > 1) continue; const qx = sy * e[2] - sz * e[1], qy = sz * e[0] - sx * e[2], qz = sx * e[1] - sy * e[0], v = (d[0] * qx + d[1] * qy + d[2] * qz) / D; if (v < 0 || u + v > 1) continue; const r = (f[0] * qx + f[1] * qy + f[2] * qz) / D; if (r > best && r < far) { best = r; hit = t; bu = u; bv = v; } }
  if (!hit) return null; const w = new Float32Array(8); hit.v.forEach((v, i) => { const k = [1 - bu - bv, bu, bv][i]; for (let j = 0; j < 4; j++) { const b = T.ok.get(hit.J[v * 4 + j]); if (b !== undefined) w[b] += hit.W[v * 4 + j] * k; } }); return { r: best, w };
}

/** 蒙皮零件：頂點與各自的八骨權重（或固定槽）→ 帶 skinIndex／skinWeight 的幾何 */
function dressUp(g, wOf) { const n = g.attributes.position.count, J = new Float32Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const q = wOf(i).map((w, k) => [k, w]).filter((e) => e[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = q.reduce((a, e) => a + e[1], 0) || 1; q.forEach(([k, w], j) => { J[i * 4 + j] = k; W[i * 4 + j] = w / s; }); if (!q.length) { J[i * 4] = FIRST + 2; W[i * 4] = 1; } } g.setAttribute('skinIndex', new GX.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new GX.BufferAttribute(W, 4)); return g; }
/** 槽權重：8 根身體骨 + 跟著鞘的比例 k */
const slotsOf = (w, k = 0) => { const s = [...w].reduce((a, b) => a + b, 0) || 1; return [0, k, ...[...w].map((v) => v / s * (1 - k))]; };

/** 帶子：path 每點 { p, n 朝外, b 帶寬方向, w 權重 }；斷面中央微隆、兩緣包邊 */
function belt(path, width, mat, trim, { closed = false, thick = .0022 } = {}) {
  const S = trim ? [[-1, -.0012, 1], [-.98, .45, 1], [-.84, .95, 1], [-.80, .60, 0], [0, .9, 0], [.80, .60, 0], [.84, .95, 1], [.98, .45, 1], [1, -.0012, 1]] : [[-1, -.0012, 0], [-.96, .5, 0], [-.7, .9, 0], [0, 1, 0], [.7, .9, 0], [.96, .5, 0], [1, -.0012, 0]], n = path.length, C = S.length, P = [], M = [], U = [], B = [], src = [], len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + path[i].p.distanceTo(path[i - 1].p)); const v = new V3(), rows = path.map((q) => S.map(([x, h]) => v.copy(q.p).addScaledVector(q.b, x * width / 2).addScaledVector(q.n, h < 0 ? h : h * thick + .0006).toArray()));
  for (let j = 0; j < n; j++) for (let i = 0; i < C; i++) { const a = rows[j][Math.max(0, i - 1)], b = rows[j][Math.min(C - 1, i + 1)], N = path[j].n, t = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, bx = path[j].b, dn = ((b[0] - a[0]) * N.x + (b[1] - a[1]) * N.y + (b[2] - a[2]) * N.z) / t, db = ((b[0] - a[0]) * bx.x + (b[1] - a[1]) * bx.y + (b[2] - a[2]) * bx.z) / t; P.push(...rows[j][i]); M.push(N.x * db - bx.x * dn, N.y * db - bx.y * dn, N.z * db - bx.z * dn); U.push(S[i][0] * width / 2, len[j]); B.push(i === 0 || i === C - 1 ? .4 : Math.abs(S[i][0]) > .7 && !S[i][2] ? .7 : 1, S[i][2] ? .5 : .12, 0, 0); src.push(j); }
  const make = (keep, m) => { const I = [], T = path[1].p.clone().sub(path[0].p), flip = T.cross(path[0].b).dot(path[0].n) < 0; for (let j = 0; j < n - 1; j++) for (let i = 0; i < C - 1; i++) { const gold = S[i][2] && S[i + 1][2] ? 1 : 0; if (gold !== keep) continue; const a = j * C + i, b = a + 1, c = a + C, d = c + 1; flip ? I.push(a, b, d, a, d, c) : I.push(a, d, b, a, c, d); } const used = new Map(), q = { p: [], n: [], u: [], b: [], s: [], i: [] }; for (const k of I) { let e = used.get(k); if (e === undefined) { used.set(k, e = q.s.length); q.s.push(src[k]); q.p.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]); q.n.push(M[k * 3], M[k * 3 + 1], M[k * 3 + 2]); q.u.push(U[k * 2], U[k * 2 + 1]); q.b.push(...B.slice(k * 4, k * 4 + 4)); } q.i.push(e); }
    const g = new GX.BufferGeometry(); for (const [k, a, z] of [['position', q.p, 3], ['normal', q.n, 3], ['uv', q.u, 2], ['aBake', q.b, 4]]) g.setAttribute(k, new GX.BufferAttribute(new Float32Array(a), z)); g.setIndex(q.i); paint(g, m); return dressUp(g, (i) => path[q.s[i]].w); };
  return trim ? [make(0, mat), make(1, trim)] : [make(0, mat)];
}

/** 一圈貼身的帶子 */
function loopPath(T, warp, width, n = 84) {
  const W = (p) => { const o = [0, 0, 0]; warp ? warp(...p, o) : o.splice(0, 3, ...p); return new V3(...o); }, Q = new GX.CatmullRomCurve3(LOOP.map(([p]) => W(p)), true, 'centripetal'), D = new GX.CatmullRomCurve3(LOOP.map(([, d]) => new V3(...d).normalize()), true, 'centripetal'), at = (i, C) => { const u = ((i / n) % 1 + 1) % 1; return C.getPoint(u); };
  const base = Array.from({ length: n }, (_, i) => ({ q: at(i, Q), d: at(i, D).normalize() })); base.forEach((s, i) => { const a = base[(i + n - 1) % n], b = base[(i + 1) % n], t = b.q.clone().addScaledVector(b.d, .1).sub(a.q.clone().addScaledVector(a.d, .1)); s.b = t.cross(s.d).normalize(); });
  const E = [-1, -.5, 0, .5, 1], rim = E.map((e) => { const R = base.map((s) => { const o = s.q.clone().addScaledVector(s.b, e * width * .5), h = cast(T, o.toArray(), s.d.toArray()); return { o, d: s.d, r: h ? h.r : NaN, w: h?.w }; }); for (let k = 0; k < n; k++) R.forEach((q, i) => { if (q.r === q.r) return; const a = R[(i + n - 1) % n], b = R[(i + 1) % n], c = a.r === a.r ? a : b.r === b.r ? b : null; if (c) { q.r = c.r; q.w = c.w; } }); R.forEach((q) => { if (!(q.r > 0)) { q.r = .1; q.w = new Float32Array(8).fill(0); q.w[2] = 1; } });
    // 先把布面的細小起伏（盤釦、滾邊）以鄰近最大值抬平，再收緊：凹處拉直、凸處貼住
    const m = R.map((q, i) => Math.max(q.r, R[(i + 1) % n].r - .004, R[(i + n - 1) % n].r - .004)), P = (i) => R[i].o.clone().addScaledVector(R[i].d, r[i]), r = [...m]; for (let k = 0; k < 90; k++) for (let i = 0; i < n; i++) { const c = P((i + n - 1) % n).add(P((i + 1) % n)).multiplyScalar(.5).sub(R[i].o).dot(R[i].d); r[i] = Math.max(m[i], Math.min(c, m[i] + .030)); } return R.map((q, i) => ({ p: P(i), w: q.w, gap: r[i] - q.r })); });
  const path = base.map((s, i) => { const l = rim[0][i], c = rim[2][i], r = rim[4][i], b = r.p.clone().sub(l.p), w = c.w.map((v, k) => (v + l.w[k] + r.w[k]) / 3), k = .0030; const mid = l.p.clone().add(r.p).multiplyScalar(.5), up = Math.max(0, ...rim.map((q, j) => q[i].p.clone().sub(l.p.clone().lerp(r.p, (E[j] + 1) / 2)).dot(s.d))); return { p: mid.addScaledVector(s.d, up + k), b: b.normalize(), d: s.d, body: w, w: slotsOf(w) }; });
  for (let i = 0; i < n; i++) { const t = path[(i + 1) % n].p.clone().sub(path[(i + n - 1) % n].p).normalize(); path[i].n = t.clone().cross(path[i].b).normalize(); if (path[i].n.dot(path[i].d) < 0) path[i].n.negate(); path[i].b.crossVectors(path[i].n, t).normalize(); path[i].t = t; }
  for (const q of path) { let up = 0; for (const u of [-.42, 0, .42]) { const h = cast(T, q.p.clone().addScaledVector(q.b, u * width).addScaledVector(q.d, -.03).toArray(), q.d.toArray(), .042); if (h) up = Math.max(up, h.r - .03 + .0010); } q.p.addScaledVector(q.d, up); } // 定案後再驗一次：還有布面高過帶子就抬起來
  return path;
}
/** 由身上一點到鞘環的短帶：一端隨身體、一端隨鞘 */
function link(A, p, width, mat, trim, sag = .004) {
  const L = A.p.distanceTo(p), n = Math.max(5, Math.round(L / .012)), t = p.clone().sub(A.p).normalize(), nn = A.n.clone().addScaledVector(t, -A.n.dot(t)); if (nn.lengthSq() < 1e-4) nn.set(0, 0, 1).addScaledVector(t, -t.z); nn.normalize(); const b = nn.clone().cross(t).normalize();
  return belt(Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return { p: A.p.clone().lerp(p, u).addScaledVector(nn, Math.sin(Math.PI * u) * sag + .0012), n: nn, b, w: slotsOf(A.body, smooth(.1, .9, u)) }; }), width, mat, trim, { thick: .0018 });
}
const place = (g, A, lift = 0) => { const q = new GX.Quaternion().setFromRotationMatrix(new GX.Matrix4().makeBasis(A.t.clone().cross(A.n), A.t, A.n)); return dressUp(xf(g, { q, p: A.p.clone().addScaledVector(A.n, lift).toArray() }), () => A.w); };

/** 同一套衣服、同一個體型，揹帶繞身的路徑不變：換兵器時不必重算 */
const seen = new WeakMap();
/** key：衣服與體型的識別物件（換裝、改體型就換一個）。light：淺色衣裳用灰紫的皮，不用深藏青。rig：角色骨架；info：sheath.js 的結果；at：靜止姿勢下鞘的姿態 { p, q, s }；hip：佩在腰側；pal 兵器配色、T 階 */
export function makeHarness(rig, info, at, { hip = false, left = false, T = 0, pal, light = false, key = null, dye = null } = {}) {
  const fh = rig.form?.fromHer, warp = fh ? (x, y, z, o) => { fh(x, y, z, o); rig.warp?.body(o[0], o[1], o[2], o); } : rig.warp?.body, yAt = (y) => (fh ? fh(0, y, 0, [0, 0, 0])[1] : y), tris = cloth(rig, yAt(hip ? .97 : 1.0), yAt(hip ? 1.22 : 1.5)), out = [], c = new GX.Color(pal?.dark?.[0] || '#2a3048'), ink = new GX.Color(light ? '#767199' : '#20283f'), base = c.clone().lerp(ink, light ? .86 : .72), mat = dye ? fin('leather', { c: dye }) : fin(T ? 'blackleather' : 'leather', { c: T ? [base.r, base.g, base.b] : light ? '#8a6a50' : '#4b3526', r: .5 }), metal = dye ? mat : T ? fin('gilt', { c: pal?.metal?.[0] || '#ecc56f', r: .3 }) : fin('brass', { r: .4 }), trim = T > 1 ? metal : null, M = new GX.Matrix4().compose(at.p, at.q, new V3(at.s, at.s, at.s)), pts = info.mounts.map((m) => new V3(...(hip ? m.hip : m.back)).applyMatrix4(M)); let path = null;
  if (!hip) {
    path = seen.get(key); if (!path) { path = loopPath(tris, warp, .013); if (key) seen.set(key, path); } const ring = [...path, path[0]]; out.push(...belt(ring, .013, mat, trim));
    for (const p of pts) { let A = path[0], d = 9; for (const q of path) { if (q.d.z > -.3) continue; const e = q.p.distanceTo(p); if (e < d) { d = e; A = q; } } out.push(...link(A, p, .011, mat, trim, .001)); }
    let F = path[0], e = 9; for (const q of path) { if (q.d.z < .3) continue; const k = Math.abs(q.p.y - (warp ? (() => { const o = [0, 0, 0]; warp(0, 1.290, 0, o); return o[1]; })() : 1.290)); if (k < e) { e = k; F = q; } } // 胸前近鎖骨處一枚小帶扣
    out.push(place(xf(loft({ prof: [[.0088, 0], [.0088, .0020], [.0078, .0030], [.0066, .0026], [0, .0026]], rz: 1.25, n: 3, seg: 24, bevel: .0004, fin: metal }), { r: [Math.PI / 2, 0, 0] }), F, .0012)); if (T > 1) out.push(...[cab([0, 0, .0026], [0, 0, 1], .0040, { bezel: metal, sy: 1.3, seg: 14 })].flat().map((g) => place(g, F, .0012)));
  } else {
    const W = (p) => { const o = [...p]; warp?.(...p, o); return o; }; for (const [i, p] of pts.entries()) { const o = W([left ? -.02 : .02, light ? 1.116 : 1.088, .004]), a = i ? -.42 : .55, d = new V3(left ? -Math.cos(a) : Math.cos(a), 0, Math.sin(a)), h = cast(tris, o, d.toArray()) || { r: .11, w: Float32Array.of(1, 0, 0, 0, 0, 0, 0, 0) }, n = d, t = new V3(0, -1, 0), A = { p: new V3(...o).addScaledVector(d, h.r + .003), n, t, b: n.clone().cross(t).normalize(), body: h.w, w: slotsOf(h.w) }; out.push(place(loft({ prof: [[.0088, -.0010], [.0088, .0024], [.0070, .0036], [0, .0040]], n: 3, seg: 18, bevel: .0004, fin: metal }).applyMatrix4(new GX.Matrix4().makeRotationX(Math.PI / 2)), A)); if (T) out.push(place(rivet([0, 0, .0036], [0, 0, 1], .0030, { fin: T > 1 ? 'gem' : metal, seg: 10 }), A)); out.push(...link({ ...A, p: A.p.clone().addScaledVector(n, .002) }, p, .0095, mat, trim, .006)); }
  }
  const free = new GX.Group(); free.matrixAutoUpdate = false; free.matrix.copy(M).invert(); const I = rig.skeleton.boneInverses;
  return { geo: join(out), bones: [free, ...BONES.map((n) => rig.map[n])], inverses: [new GX.Matrix4(), ...BONES.map((n) => I[rig.map[n].userData.index])], free, path, tris };
}
