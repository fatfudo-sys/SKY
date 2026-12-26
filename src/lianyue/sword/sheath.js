// 鞘與揹帶座：依刃的實際外形長出來。
// 收放時刃要能順著鞘滑動，所以整個鞘建在「弧座標」裡：t 沿刃身中線的弧長（鞘口為 0）、r 離中線的距離；
// 直刃的弧退化成直線。刃沿弧滑 s 公尺＝繞圓心轉 κs，r 不變，因此鞘在 t 處的寬度取 t 以下所有刃段的最大值，抽到哪裡都不會割到鞘壁。
// 座標與兵器相同（原點在握把上緣，+Y 朝尖端），鞘與收好的兵器用同一個姿態就會對齊。背掛、腰掛時 +Z 都是貼身那一面。
import * as GX from '../gl/index.js';
import * as kit from '../core/kit.js';
import { fin, paint, join, loft, strip, ring, rivet, cab, sweep, bake, xf, handle, spiral } from './craft.js';

const N = 80, TAU = Math.PI * 2, { clamp, smooth, lerp } = kit, hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
/** 刃與鞘壁的空隙、鞘壁（木胎連漆）的厚度 */
const GAP = 0.0015, WALL = 0.0032;
/** 吞口、護刃等貼著刃根的金具：比刃厚不到這麼多的，鞘口放寬把它含進去；再厚的就擋在鞘外 */
const SLACK = 0.0085;
/** 刃太寬或分成數截、彎得太深，套不進鞘的：用皮托揹著 */
const OPEN = new Set(['liyue', 'wandao', 'shitou']), POLE = new Set(['glaive', 'staff', 'cane']);
export const hasSheath = (kind) => kind !== 'fist';

/* ── 弧座標 ── */
function arc(x0, y0, h, k) {
  if (Math.abs(k) < 1e-4) k = k < 0 ? -1e-4 : 1e-4; const ox = x0 + Math.cos(h) / k, oy = y0 - Math.sin(h) / k;
  return { k, ox, oy, /** (t, r) → [x, y, 法線x, 法線y]，法線朝 +r（刀背） */ at(t, r = 0) { const q = h + k * t, c = Math.cos(q), s = Math.sin(q), w = r - 1 / k; return [ox + w * c, oy - w * s, c, -s]; },
    /** (x, y) → [t, r] */ to(x, y) { const u = x - ox, v = y - oy, g = Math.sign(k), l = hyp(u, v), a = Math.atan2(v * g, -u * g); return [(a - h) / k, 1 / k - g * l]; } };
}

/** 沿刃身切片：每片左右緣 */
function slices(list, y0, y1, n) {
  const L = new Float64Array(n + 1).fill(9), R = new Float64Array(n + 1).fill(-9), put = (y, x) => { const i = Math.round((y - y0) / (y1 - y0) * n); if (i < 0 || i > n) return; if (x < L[i]) L[i] = x; if (x > R[i]) R[i] = x; };
  for (const { p, I } of list) for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = I[i + k] * 3, b = I[i + (k + 1) % 3] * 3, m = Math.min(60, Math.ceil(Math.abs(p[a + 1] - p[b + 1]) / (y1 - y0) * n * 1.5)); for (let q = 0; q <= m; q++) { const t = m ? q / m : 0; put(p[a + 1] + (p[b + 1] - p[a + 1]) * t, p[a] + (p[b] - p[a]) * t); } }
  return { L, R };
}

/** 把零件拆成互不相連的小件（同位置的頂點視為相連） */
function pieces(g) {
  const P = g.attributes.position.array, n = P.length / 3, I = g.index ? g.index.array : [...Array(n).keys()], id = new Int32Array(n).map((_, i) => i), find = (a) => { while (id[a] !== a) a = id[a] = id[id[a]]; return a; }, H = new Map();
  for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 2e4) * 4e9 + Math.round(P[i * 3 + 1] * 2e4) * 6e4 + Math.round(P[i * 3 + 2] * 2e4), j = H.get(k); if (j === undefined) H.set(k, i); else id[find(i)] = find(j); }
  for (let i = 0; i < I.length; i += 3) { const a = find(I[i]); id[find(I[i + 1])] = a; id[find(I[i + 2])] = a; }
  const out = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let q = out.get(r); if (!q) out.set(r, q = { v: [], lo: 9, hi: -9 }); q.v.push(i); const y = P[i * 3 + 1]; if (y < q.lo) q.lo = y; if (y > q.hi) q.hi = y; } for (const q of out.values()) q.p = P; return [...out.values()];
}

/** 找出刃身（要進鞘的部分）、鞘口的高度，與露在鞘外、收刀時要收攏的飾件。
 *  parts：[{ geo, mat, anim, bone }]。每個零件若有要收攏的頂點，記在 p.fold（每頂點一個收攏點編號，0＝不收） */
function survey(parts, len, id) {
  const still = parts.filter((p) => !p.anim && !p.bone), B = still.filter((p) => p.mat === 'blade').map((p) => ({ part: p, all: pieces(p.geo) })), bits = B.flatMap((b) => b.all), top = Math.max(...bits.map((q) => q.hi)), span = Math.max(...bits.map((q) => q.hi - q.lo)), core = bits.filter((q) => q.hi - q.lo > Math.min(span, len) * (bits.length > 40 ? .3 : .22)), set = new Set(core);
  const tri = B.map((b) => { const g = b.part.geo, on = new Uint8Array(g.attributes.position.count); for (const q of b.all) if (set.has(q)) for (const i of q.v) on[i] = 1; const I = g.index ? g.index.array : [...on.keys()], J = []; for (let i = 0; i < I.length; i += 3) if (on[I[i]]) J.push(I[i], I[i + 1], I[i + 2]); return { p: g.attributes.position.array, I: J }; });
  let flat = .003; for (const q of core) for (const i of q.v) if (q.p[i * 3 + 1] > .05) flat = Math.max(flat, Math.abs(q.p[i * 3 + 2])); return { still, B, set, tri, flat, top };
}

/** 由刃緣求最貼的弧：先以中線的二次式起頭，再縮小鞘的總寬 */
function fitArc(S, y0, top) {
  const n = 60, { L, R } = slices(S.tri, y0, top, n), Y = (i) => y0 + (top - y0) * i / n, ok = []; for (let i = 0; i <= n; i++) if (L[i] < 8) ok.push(i);
  const cost = (q) => { const A = arc(q[0], y0, q[1], q[2]); let l = 0, r = 0, s = 0; for (let j = ok.length - 1; j >= 0; j--) { const i = ok[j]; l = Math.min(l, A.to(L[i], Y(i))[1]); r = Math.max(r, A.to(R[i], Y(i))[1]); s += r - l + Math.abs(r + l) * .25; } return s; };
  const c = (i) => (L[i] + R[i]) / 2, a = c(ok[2]), m = c(ok[ok.length >> 1]), e = c(ok[ok.length - 3]), T = Y(ok[ok.length - 3]) - Y(ok[2]), k = (a - 2 * m + e) * 4 / (T * T); let x = Math.abs(k) < .03 ? [a, 0, 0] : [a, (e - a) / T - k * T / 2, k], f = cost(x), st = [.004, .02, .08];
  if (x[2]) for (let it = 0; it < 90; it++) { let hit = false; for (let d = 0; d < 3; d++) for (const s of [1, -1]) { const y = [...x]; y[d] += st[d] * s; const v = cost(y); if (v < f - 1e-9) { x = y; f = v; hit = true; } } if (!hit) { st = st.map((v) => v * .5); if (st[0] < 1e-4) break; } } return arc(x[0], y0, x[1], x[2]);
}

const spread = (a, w, up) => { const m = a.map((_, i) => { let v = a[i]; for (let k = -w; k <= w; k++) v = Math.max(v, a[clamp(i + k, 0, N)]); return v; }), s = m.map((_, i) => { let q = 0; for (let k = -w; k <= w; k++) q += m[clamp(i + k, 0, N)]; return q / (2 * w + 1); }); for (let i = N - 1; i >= 0; i--) s[i] = Math.max(s[i], s[i + 1]); return s; };

/** 各兵器的鞘。skin：鞘身的料 [凡, 黃玄, 地天]；metal：凡階與其上的金具；n 斷面（2 橢圓、3 圓角方）；deco 鑲嵌圖樣 */
const STYLE = {
  taisu: { skin: [['darkwood', '#5a3826'], ['blacklacquer', '#17120f'], ['blacklacquer', '#10201e']], metal: ['bronze'], n: 2.5, deco: 'cloud', slide: 'jade', wrap: ['hemp', '#8d7650'] },
  huangyu: { skin: [['leather', '#5d2a20'], ['lacquer', '#7a1a18'], ['lacquer', '#8a1518']], metal: ['brass'], n: 2.2, deco: 'plume' },
  panlong: { skin: [['leather', '#3b4136'], ['rayskin', '#2f6156'], ['rayskin', '#235a50']], metal: ['iron'], n: 2.2, deco: 'wave' },
  xingque: { skin: [['blackleather', '#2a2d3c'], ['lacquer', '#171c40'], ['lacquer', '#12163a']], metal: ['iron'], n: 2.8, deco: 'star' },
  mujian: { skin: [['wood', '#9c7146'], ['peach', '#96603a'], ['peach', '#8a5230']], metal: [null, 'copper'], n: 2.4, deco: 'charm', wrap: ['hemp', '#a08a5e'] },
  gujian: { skin: [['blacklacquer', '#241a14'], ['blacklacquer', '#1c1512'], ['blacklacquer', '#17110f']], metal: ['patina', 'bronze'], n: 2.7, deco: 'thunder', slide: 'jade', wrap: ['silk', '#6e2a20'], rings: '#7a2018' },
  yanling: { skin: [['blackleather', '#33302c'], ['rayskin', '#33473f'], ['rayskin', '#2a3a5c']], metal: ['brass'], n: 2.2, deco: 'cloud', plate: true },
  changdao: { skin: [['leather', '#4a3325'], ['blackleather', '#2a2a30'], ['blackleather', '#1e2c44']], metal: ['iron'], n: 2.2, deco: 'wave', wrap: ['silk', '#26466c'], plate: true },
  benming: { skin: [['linen', '#a2917a'], ['lacquer', '#5a2440'], ['lacquer', '#6a2a4c']], metal: ['iron'], n: 2.2, deco: 'lotus', wrap: ['hemp', '#93805f'] },
  yaodao: { skin: [['blacklacquer', '#15100f'], ['blacklacquer', '#170d0e'], ['lacquer', '#3c0c10']], metal: ['horn', 'horn', 'shakudo'], n: 2.1, deco: 'flame', saya: true, wrap: ['silk', '#7d1c22'] },
};
const pick = (l, T) => l[Math.min(l.length - 1, T ? (T > 2 ? 2 : 1) : 0)];

/** 鞘面的裁片：f(u 0..1 繞一圈, v 0..1 沿鞘) → { p, ao, wear }。法線由格子差分，uv 以公尺計 */
function wrapGrid(f, cols, rows, mat, inside = false) {
  const n = (cols + 1) * (rows + 1), P = new Float32Array(n * 3), M = new Float32Array(n * 3), U = new Float32Array(n * 2), B = new Float32Array(n * 4), I = [], W = cols + 1;
  for (let j = 0; j <= rows; j++) { let len = 0; for (let i = 0; i <= cols; i++) { const k = j * W + i, q = f(i / cols, j / rows); P.set(q.p, k * 3); if (i) len += hyp(P[k * 3] - P[k * 3 - 3], P[k * 3 + 1] - P[k * 3 - 2], P[k * 3 + 2] - P[k * 3 - 1]); U[k * 2] = len; U[k * 2 + 1] = q.t ?? q.p[1]; B[k * 4] = q.ao ?? 1; B[k * 4 + 1] = q.wear || 0; } }
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const k = (j * W + i) * 3, a = (j * W + (i ? i - 1 : cols - 1)) * 3, b = (j * W + (i < cols ? i + 1 : 1)) * 3, c = (Math.max(0, j - 1) * W + i) * 3, d = (Math.min(rows, j + 1) * W + i) * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[d] - P[c], v = P[d + 1] - P[c + 1], w = P[d + 2] - P[c + 2]; let X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u; const l = hyp(X, Y, Z); if (l > 1e-14) { X /= l; Y /= l; Z /= l; } else { X = Z = 0; Y = 1; } const s = inside ? 1 : -1; M[k] = X * s; M[k + 1] = Y * s; M[k + 2] = Z * s; }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; if (inside) I.push(a, b, d, a, d, c); else I.push(a, d, b, a, c, d); }
  const g = new GX.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', M, 3], ['uv', U, 2], ['aBake', B, 4]]) g.setAttribute(k, new GX.BufferAttribute(a, s)); g.setIndex(I); return paint(g, mat);
}

/** 所有兵器共用的入口。d：兵器設計；parts：零件（會寫入 fold）；grip：holds.js 量到的握柄。
 *  回傳 { raw 幾何, mouth 鞘口高, end, t 最大半厚, arc, depth 刃在鞘裡的長度, at(t) 斷面, mounts 掛點, pivots 收攏點, open } */
export function makeCarrier(id, d, T, parts, grip) {
  return POLE.has(grip.kind) ? poleHolder(d, T, grip) : OPEN.has(id) ? openHolder(id, d, T, parts, grip) : scabbard(id, d, T, parts);
}

function scabbard(id, d, T, parts) {
  const S = survey(parts, d.len, id), st = STYLE[id] || d.style || STYLE.taisu, fits = S.still.filter((p) => p.mat !== 'blade').map((p) => ({ part: p, all: p.mat === 'crystal' && p.geo.attributes.position.count > 4000 ? pieces(p.geo) : pieces(p.geo) }));
  let A = fitArc(S, .04, S.top); const wide = (y0) => { const { L, R } = slices(S.tri, y0, S.top, N), l = [], r = []; for (let i = 0; i <= N; i++) { const y = y0 + (S.top - y0) * i / N; if (L[i] < 8) { const a = A.to(L[i], y), b = A.to(R[i], y); l.push([a[0], -a[1]]); r.push([b[0], b[1]]); } } return [l, r]; };
  // 根部若比刃身寬很多（蓮座、外翻的雙鋒），鞘口只放寬到一定程度，超出的收刀時併攏
  const [l0, r0] = wide(.02), T0 = S.top - .02, ref = (a, f) => Math.max(...a.filter(([t]) => t > T0 * f).map((q) => q[1])), lim = [ref(l0, .36) + .012, ref(r0, .36) + .012], room = (t, r) => r < lim[1] && -r < lim[0];
  // 鞘口：貼著護手、吞口最高處（擋在鞘壁那一圈裡的零件）；護手本身不會被收攏
  let mouth = .004; const cz = S.flat + GAP; for (const f of fits) for (const q of f.all) { if (q.lo > .035) continue; let hug = false; for (const i of q.v) if (Math.abs(q.p[i * 3]) < .012 && q.p[i * 3 + 1] < .03) { hug = true; break; } if (!hug) continue; q.guard = true; for (const i of q.v) { const x = q.p[i * 3], y = q.p[i * 3 + 1], z = Math.abs(q.p[i * 3 + 2]); if (y <= mouth || y > .042) continue; // 再高的收刀時併進鞘裡，不讓鞘口離護手太遠
         const r = A.to(x, y)[1]; if (r > lim[1] + WALL + .004 || -r > lim[0] + WALL + .004) continue; if (st.saya && z < S.flat + .0035) continue; if (z > cz + SLACK && f.part.mat !== 'crystal') mouth = y; } }
  mouth += .0012; A = rebase(A, mouth);
  // 刃緣輪廓：由尖往口取最大值
  const end = A.to(0, S.top)[0], tip = Math.max(...S.tri.flatMap((q) => { let m = 0; for (const i of q.I) m = Math.max(m, A.to(q.p[i * 3], q.p[i * 3 + 1])[0]); return m; })), len = tip + .016 + .002 * T, L = new Array(N + 1).fill(.004), R = new Array(N + 1).fill(.004), Z = new Array(N + 1).fill(S.flat * .8), pivots = [], bin = (t) => Math.round(t / len * N);
  const grow = (t, r, z) => { const i = bin(t); if (i < 0 || i > N) return; if (r > R[i]) R[i] = r; if (-r > L[i]) L[i] = -r; if (z > Z[i]) Z[i] = z; };
  for (const { p, I } of S.tri) for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = I[i + k] * 3, b = I[i + (k + 1) % 3] * 3, m = Math.min(80, Math.ceil(Math.abs(p[a + 1] - p[b + 1]) / len * N * 1.5)); for (let q = 0; q <= m; q++) { const s = m ? q / m : 0, [t, r] = A.to(p[a] + (p[b] - p[a]) * s, p[a + 1] + (p[b + 1] - p[a + 1]) * s); if (t > -.004) grow(t, clamp(r, -lim[0], lim[1]), Math.abs(p[a + 2] + (p[b + 2] - p[a + 2]) * s)); } }
  // 收攏點：沿刃身每 5 公分一個，飾件收進刃裡
  const pin = (t) => { const i = clamp(Math.round(t / .05), 0, 63); if (!pivots[i]) { const q = A.at(Math.min(i * .05, tip * .97), 0); pivots[i] = [q[0], q[1], 0]; } return i + 1; }, folds = (part) => (part.fold ||= new Uint8Array(part.geo.attributes.position.count));
  const zmax = S.flat + .0045, zroot = cz + SLACK + .0004; for (const f of [...fits, ...S.B]) for (const q of f.all) {
    const main = S.set.has(q); let out = false, near = 9, nt = 0, inside = []; for (const i of q.v) { const [t, r] = A.to(q.p[i * 3], q.p[i * 3 + 1]), z = Math.abs(q.p[i * 3 + 2]); if (t < .004) { const e = Math.abs(r) + Math.max(0, -t); if (e < near) { near = e; nt = 0; } if (t < -.002) continue; } const w = Math.max(0, r - (R[clamp(bin(t), 0, N)] + .004), -r - (L[clamp(bin(t), 0, N)] + .004)), far = w > (q.guard && t < .11 ? .006 : 0) || z > (q.guard && t < .11 ? zroot : zmax) || t > tip + .004, e = Math.abs(r) + z; if (e < near) { near = e; nt = t; } if (far) { if (main) { if (!room(t, r)) folds(f.part)[i] = pin(t); } else if (!q.guard) out = true; else if (t > .002 && z > zroot && w < .012) folds(f.part)[i] = pin(.03); } else inside.push(t, r, z); }
    if (out && !main) { { const F = folds(f.part), k = pin(Math.max(0, nt)); for (const i of q.v) F[i] = k; } } else if (!main) for (let i = 0; i < inside.length; i += 3) if (inside[i] > 0) grow(inside[i], inside[i + 1], inside[i + 2]); }
  // 滑動時每一段刃都要通過它上方的鞘：寬、厚都由尖往口遞增
  for (const a of [L, R, Z]) for (let i = N - 1; i >= 0; i--) a[i] = Math.max(a[i], a[i + 1]); const l = spread(L, 3), r = spread(R, 3), z = spread(Z, 4), get = (a, t) => { const f = clamp(t / len * N, 0, N - 1e-6), i = Math.floor(f); return a[i] + (a[i + 1] - a[i]) * (f - i); }, body = Math.max(.0088, .0072 + .0002 * T);
  const at = (t) => { const a = get(l, t), b = get(r, t), u = clamp(t / len), q = smooth(1 - .024 / len, 1, u), k = Math.sqrt(Math.max(0, 1 - q * q * .55)); return { c: (b - a) / 2, w: ((a + b) / 2 + GAP + WALL) * k, z: st.round ? ((a + b) / 2 + GAP + WALL) * k : Math.max(body, get(z, t) + GAP + WALL * .9) * (.72 + .28 * k) }; };
  /** 鞘內的空腔（給測試）：[最小 r, 最大 r, 半厚] */
  const room2 = (t) => { const s = at(clamp(t, 0, len)); return [s.c - s.w + WALL, s.c + s.w - WALL, s.z - WALL * .9]; };
  const geo = build(id, st, d, T, A, at, len, tip); return { raw: geo.raw, mouth, end: A.at(len)[1], len, t: Math.max(at(0).z, at(len * .3).z), arc: A, depth: tip, at, room: room2, mounts: geo.mounts, throat: geo.throat, pivots, open: false };
}
/** 同一條弧，把 t=0 移到 y0 */
function rebase(A, y0) { let t = 0; for (let i = 0; i < 6; i++) { const p = A.at(t); t += (y0 - p[1]) / Math.max(.2, p[2]); } const p = A.at(t); return arc(p[0], p[1], Math.atan2(-p[3], p[2]), A.k); }

function build(id, st, d, T, A, at, len, tip) {
  const out = [], m0 = st.metal[Math.min(T > 1 ? 2 : T, st.metal.length - 1)], pal = d.pal.metal[0], METAL = T && !/horn|shakudo|copper|bronze/.test(m0 || '') ? fin('gilt', { c: pal, r: T > 2 ? .22 : .30 }) : m0 ? fin(m0, T > 1 && /shakudo/.test(m0) ? {} : { r: .38 }) : null, silver = lum(pal) > .62 && Math.abs(sat(pal)) < .28, trim = T > 1 ? fin(silver ? 'silver' : 'gilt', { c: pal, r: .24 }) : METAL;
  const [sn, sc] = pick(st.skin, T), SKIN = fin(sn, { c: sc }), seg = T ? 28 : 22, E = 2 / st.n;
  /** 鞘面上的點：a 繞行角（0＝刀背側 +r，π/2＝+Z）、lift 高出表面 */
  const skin = (t, a, lift = 0) => { const s = at(t), c = Math.cos(a), n = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** E, z = Math.sign(n) * Math.abs(n) ** E; let nx = Math.sign(c) * Math.abs(c) ** (2 - E) / s.w, nz = Math.sign(n) * Math.abs(n) ** (2 - E) / s.z; const q = hyp(nx, nz) || 1; nx /= q; nz /= q; const p = A.at(t, s.c + x * s.w + nx * lift); return [p[0], p[1], z * s.z + nz * lift, p[2] * nx, p[3] * nx, nz]; };
  /** 一圈金具或纏帶：rows [[t 位移, 高, 磨亮, 遮蔽], ...]，edge(a) 讓邊緣隨角度起伏（雲頭邊） */
  const band = (rows, mat, { edge = null, sg = seg } = {}) => out.push(wrapGrid((u, v) => { const [t, h, w = 0, ao = 1] = rows[Math.round(v * (rows.length - 1))], a = u * TAU, e = edge ? edge(a, t) : 0; return { p: skin(t + e, a, h).slice(0, 3), t, wear: w, ao }; }, sg, rows.length - 1, mat));
  /** 倒角平箍：底 t0、高 h、突起 k */
  const hoop = (t0, h, k, mat = METAL, bead = true) => { if (!mat) return; const b = Math.min(.0012, h * .2); band(bead && h > .009 ? [[t0, -.0004, 0, .5], [t0 + .0003, k * .9, .6], [t0 + b, k * 1.35, .7], [t0 + b * 2, k * .9, .1, .6], [t0 + b * 2.4, k * .7, 0, .8], [t0 + h - b * 2.4, k * .7, 0, .8], [t0 + h - b * 2, k * .9, .1, .6], [t0 + h - b, k * 1.35, .7], [t0 + h - .0003, k * .9, .6], [t0 + h, -.0004, 0, .5]] : [[t0, -.0004, 0, .5], [t0 + .0004, k * .75, .7], [t0 + h * .3, k, .2], [t0 + h * .7, k, .2], [t0 + h - .0004, k * .75, .7], [t0 + h, -.0004, 0, .5]], mat); };
  const cord = (t0, t1, mat, w = .0034) => { const n = Math.max(1, Math.round((t1 - t0) / w)), rows = []; for (let i = 0; i < n; i++) for (const [f, h, ao] of [[.02, .15, .35], [.30, .95, 1], [.70, .95, 1]]) rows.push([t0 + (i + f) * (t1 - t0) / n, h * w * .42, 0, ao]); rows.push([t1, -.0003, 0, .5]); band(rows, mat, { sg: 14 }); };
  // 鞘身（木胎髹漆／蒙皮）、鞘口內壁
  const rows = 26 + (Math.abs(A.k) > .1 ? 10 : 0); out.push(wrapGrid((u, v) => { const t = v * len; return { p: skin(t, u * TAU, 0).slice(0, 3), t, wear: smooth(.75, 1, Math.abs(Math.cos(u * TAU))) * (T ? .06 : .3), ao: 1 }; }, seg, rows, SKIN));
  out.push(wrapGrid((u, v) => { const t = [-.0002, .0002, .035][Math.round(v * 2)], s = at(Math.max(0, t)), a = u * TAU, k = v < .1 ? 0 : v < .6 ? 1 : 1, c = Math.cos(a), n = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** E * (s.w - k * WALL * .8), z = Math.sign(n) * Math.abs(n) ** E * (s.z - k * WALL * .7), p = A.at(t, s.c + x); return { p: [p[0], p[1], z], t, ao: v < .6 ? .7 : .05 }; }, seg, 2, fin(T ? 'darkwood' : 'wood', { c: T ? '#3a241a' : '#6d4c30' }), true));
  const w0 = at(.02).w, face = (s) => (x, t) => { const q = at(t).w, a = Math.acos(clamp(Math.sign(x) * Math.min(1, Math.abs(x) / q) ** (1 / E), -1, 1)); return skin(t, s * a, 0); };
  // 鞘口護環
  if (st.saya) hoop(0, .013, .0010, fin(T > 1 ? 'shakudo' : 'horn', { c: T > 1 ? '#3a2c2e' : '#2a211b' }), false);
  else if (METAL) { const h = .030 + .003 * T, cl = T > 0; band([[-.0002, -.0006, 0, .5], [0, .0022, .8], [.0014, .0032, .8], [.0034, .0032, .3], [.0044, .0018, 0, .5], [.0056, .0016, 0, .85], [h - .0075, .0016, 0, .85], [h - .0055, .0026, .7], [h - .0032, .0026, .7], [h - .0020, .0016, .1, .7], [h, .0013, .6], [h + .0004, -.0004, 0, .5]], METAL, { edge: cl ? (a, t) => (t > h - .009 ? .010 * Math.abs(Math.sin(a)) ** 6 - .002 : 0) : null }); if (T > 1) for (const s of [1, -1]) { const p = skin(.0175, s * Math.PI / 2, .0014); out.push(...[cab(p.slice(0, 3), p.slice(3), .0040, { bezel: trim, sy: 1.25, seg: 14 })].flat()); } }
  else cord(.002, .020, fin(...wrapOf(st)));
  // 掛點：兩道箍，靠身體那面（腰掛的在上緣）有環
  const t1 = clamp(.075 + w0 * .5, .08, .11), t2 = t1 + clamp(len * .27, .16, .23), mounts = []; const mh = st.plate ? .020 : .013;
  for (const [i, t] of [t1, t2].entries()) {
    if (st.saya) { /* 太刀緒：只纏繩，不用箍 */ } else if (METAL) hoop(t - mh / 2, mh, .0018); else cord(t - .008, t + .008, fin(...wrapOf(st)));
    if (st.plate && METAL) for (const s of [1, -1]) { const on = face(s), w = at(t).w * .55; for (const e of [1, -1]) out.push(strip((x, y) => { const p = on(x, y); return [p[0] + p[3] * .0012, p[1] + p[4] * .0012, p[2] + p[5] * .0012, p[3], p[4], p[5]]; }, [[-w, t + e * mh * .5], [-w * .4, t + e * (mh * .5 + .004)], [0, t + e * (mh * .5 + .011)], [w * .4, t + e * (mh * .5 + .004)], [w, t + e * mh * .5]], { w: .0011, groove: 0, lift: .0009, fin: METAL })); }
    const lug = (a, k) => { const p = skin(t, a, .0040), g = ring(.0062, .0013, { seg: 18, rad: 6, fin: METAL || fin('hemp', { c: st.wrap[1] }) }), n = new GX.Vector3(p[3], p[4], p[5]), up = new GX.Vector3(...axis(A, t)), q = new GX.Quaternion().setFromRotationMatrix(new GX.Matrix4().makeBasis(up, n, new GX.Vector3().crossVectors(up, n))); out.push(xf(g, { q, p: [p[0] + p[3] * .0035, p[1] + p[4] * .0035, p[2] + p[5] * .0035] })); return [p[0] + p[3] * .008, p[1] + p[4] * .008, p[2] + p[5] * .008]; };
    mounts.push({ t, back: lug(Math.PI / 2), hip: lug(0) }); }
  // 玉璏：革帶穿過的玉座（漢劍、古劍），朝外那面
  if (st.slide && T) { const t = (t1 + t2) / 2 + .004, h = .050 + .004 * T, wd = Math.min(.0135, w0 * .62), jade = fin(T > 3 ? 'whitejade' : 'jade', { c: T > 3 ? '#e4ead9' : '#8dbb9d' }), p = skin(t, -Math.PI / 2), prof = (x) => .0046 * (1 - .25 * (x * x)), g = kit.grid((u, v) => { const x = (u * 2 - 1), y = v * 2 - 1, e = Math.min(1, (1 - Math.abs(x)) * 5, (1 - Math.abs(y)) * 14); return [x * wd, y * h / 2, .0004 + (prof(x) + .0022 * smooth(.80, .95, Math.abs(y)) - .0009 * smooth(.6, .5, Math.abs(x)) * smooth(.76, .7, Math.abs(y))) * Math.sqrt(Math.max(0, e))]; }, 12, 22, { flip: false }); uvMetres(g); paint(g, jade); const q = new GX.Quaternion().setFromRotationMatrix(new GX.Matrix4().makeBasis(new GX.Vector3(-p3(A, t)[0], -p3(A, t)[1], 0), new GX.Vector3(...axis(A, t)), new GX.Vector3(0, 0, -1))); out.push(xf(g, { q, p: p.slice(0, 3) })); }
  // 纏繩、色帶
  if (st.wrap && !st.saya && (T < 2 || id === 'changdao')) { const W = fin(...wrapOf(st)), a = t2 + .035; if (!T || id === 'changdao') cord(t1 + .016, t2 - .016, W, id === 'changdao' ? .0066 : .0054); if (!T) cord(Math.min(a + .10, len - .15), Math.min(a + .13, len - .12), W); }
  if (st.rings && T) for (const f of [.52, .66, .80]) { const c = fin('lacquer', { c: st.rings }); hoop(len * f - .006, .012, .0005, c, false); if (T > 1) for (const e of [-.0075, .0065]) hoop(len * f + e, .0018, .0007, trim, false); }
  if (st.saya) { // 栗形與下緒：角製的繩座，緒穿過後繞鞘打結
    const W = fin(...wrapOf(st)), p = skin(t1, -Math.PI / 2), up = axis(A, t1), HN = fin(T > 1 ? 'shakudo' : 'horn', { c: '#2c231d' }); out.push(xf(loft({ prof: [[.0085, 0], [.0080, .0035], [.0058, .0068], [0, .0078]], rz: .52, seg: 18, bevel: .0006, fin: HN }), { q: new GX.Quaternion().setFromRotationMatrix(new GX.Matrix4().makeBasis(new GX.Vector3(...up), new GX.Vector3(0, 0, -1), new GX.Vector3(-up[1], up[0], 0).negate())), p: [p[0], p[1], p[2] + .0005] })); if (T) for (const s of [1, -1]) out.push(xf(ring(.0026, .0007, { seg: 12, rad: 5, fin: trim }), { p: [p[0] + up[1] * -s * .0046, p[1] + up[0] * s * .0046, p[2] - .0042], r: [0, Math.PI / 2, 0] }));
    cord(t1 + .012, t1 + .026, W, .0035); cord(t2 - .007, t2 + .007, W, .0035); for (const k of [-1, 1]) { const at0 = (t, x, l) => { const q = face(-1)(x, t); return [q[0] + q[3] * l, q[1] + q[4] * l, q[2] + q[5] * l]; }; out.push(sweep([at0(t1, .003 * k, .004), at0(t1 + .012, .006 * k, .003), at0(t1 + .032, .009 * k, .0035), at0(t1 + .050, .005 * k, .003), at0(t1 + .036, .001 * k, .0045), at0(t1 + .060, .004 * k, .003), at0(t1 + .085, .007 * k, .003)], .0017, { seg: 22, rad: 6, fin: W })); } if (T > 1) hoop(len * .5, .004, .0010, trim, false); }
  // 鞘尾
  { const h = .040 + .008 * T + (st.plate ? .02 : 0), t0 = len - h, M = st.saya ? fin(T > 1 ? 'shakudo' : 'horn', { c: T > 1 ? '#3a2c2e' : '#2a211b' }) : METAL || SKIN, k = METAL ? .0020 : .0004, cap = [[len - .0032, k], [len - .0010, k * .5, .7], [len, -.0016, .7]]; if (METAL || st.saya) { const g = st.saya ? len - .022 : t0; band([[g, -.0004, 0, .5], [g + .0006, k * .8, .7], [g + .0022, k * 1.2, .5], ...(st.saya ? [] : [[g + .0040, k * .8, 0, .7], [lerp(g, len, .5), k * .8]]), [len - .012, k * .85], ...(st.saya ? [] : [[len - .0105, k * 1.5, .7], [len - .0060, k * 1.5, .7], [len - .0050, k, 0, .7]]), ...cap], M, { edge: T && !st.saya ? (a, t) => (t < t0 + .003 ? -.012 * Math.abs(Math.sin(a)) ** 5 : 0) : null }); }
    out.push(wrapGrid((u, v) => { const q = [1, .6, 0][Math.round(v * 2)], s = at(len), p = skin(len, u * TAU, METAL ? -.0016 : 0), c = A.at(len + .0012 * (1 - q), s.c); return { p: [c[0] + (p[0] - c[0]) * q, c[1] + (p[1] - c[1]) * q, p[2] * q], t: len, wear: .3 }; }, seg, 2, METAL || st.saya ? M : SKIN)); if (METAL && T > 1 && !st.saya) for (const s of [1, -1]) { const p = skin(len - h * .45, s * Math.PI / 2, k * .8); out.push(rivet(p.slice(0, 3), p.slice(3), .0026, { fin: trim })); } }
  // 刻痕：朝外那面一道一道並排，五道一組，最新的一道還沒上色（柳青霜）
  if (st.notch) for (const sg of [1, -1]) for (let i = 0; i < st.notch; i++) { const t = t2 + .040 + i * .0092 + Math.floor(i / 5) * .007, w = at(t).w * (.52 + .10 * Math.sin(i * 2.7)), k = .0022 * Math.sin(i * 1.9), on = face(sg); if (t < len - .06) out.push(strip((x, y) => { const p = on(x, y); return [p[0] + p[3] * .0005, p[1] + p[4] * .0005, p[2] + p[5] * .0005, p[3], p[4], p[5]]; }, Array.from({ length: 5 }, (_, j) => [w * (j / 2 - 1), t + k * (1 - j / 2)]), { w: .0024, seg: 4, groove: 0, lift: .0010, fin: fin('wood', { c: i === st.notch - 1 ? '#f6ead0' : '#e8b48a' }), smoothPath: false })); }
  if (T) deco(st.deco, T, { out, face, at, len, a: t2 + .030, b: len - .055 - .010 * T, up: [.045 + .004 * T, t1 - .014], trim, silver });
  st.extra?.(out, { A, len, at, skin }); // 鞘上另外接的東西（掃帚的帚頭）
  return { raw: join(out), mounts, throat: .055 };
}
const wrapOf = (st) => [st.wrap?.[0] || 'hemp', { c: st.wrap?.[1] || '#8d7650' }], lum = (h) => { const c = new GX.Color(h); return c.r * .3 + c.g * .6 + c.b * .1; }, sat = (h) => { const c = new GX.Color(h), a = Math.max(c.r, c.g, c.b); return a ? 1 - Math.min(c.r, c.g, c.b) / a : 0; };
const axis = (A, t) => { const p = A.at(t); return [-p[3], p[2], 0]; }, p3 = (A, t) => { const p = A.at(t); return [p[2], p[3]]; };
function uvMetres(g) { const p = g.attributes.position.array, u = g.attributes.uv.array; for (let i = 0; i < u.length / 2; i++) { u[i * 2] = p[i * 3]; u[i * 2 + 1] = p[i * 3 + 1]; } g.deleteAttribute('aTan'); }

/** 鑲嵌：金銀絲嵌進漆面。階越高線越密，天階的槽底才透一點靈光；a..b 是第二道箍與鞘尾之間 */
function deco(kind, T, { out, face, at, len, a, b, up, trim, silver }) {
  const gl = T > 3 ? .35 : 0, W = (t) => at(t).w * .62, line = (s, P, o = {}) => out.push(strip(face(s), P, { w: T > 1 ? .0008 : .0006, groove: .0005, lift: .0003, glow: gl, fin: trim, bed: 'shakudo', seg: P.length > 8 ? Math.round(P.length * .8) : P.length * 2, ...o })), S = b - a, both = (f) => { for (const s of [1, -1]) f(s); }, V = (cx, ct, r0, r1, a0, n, m = 14) => Array.from({ length: m + 1 }, (_, i) => { const q = i / m, g = a0 + q * n * TAU, r = r0 * (r1 / r0) ** q; return [cx + Math.cos(g) * r, ct + Math.sin(g) * r]; });
  const reach = T < 2 ? .30 : T < 3 ? .55 : 1, n = Math.max(1, Math.round(S * reach / .062)), step = S * reach / n; if (S < .08) return;
  both((s) => {
    if (kind === 'cloud') { for (let i = 0; i < n; i++) { const t = a + (i + .5) * step, w = W(t), k = i % 2 ? 1 : -1; line(s, V(k * w * .28, t, w * .60, w * .10, k > 0 ? Math.PI : 0, k * 1.3)); line(s, [[-k * w * .32, t], [-k * w * .75, t + step * .28], [k * w * .1, t + step * .55]]); } if (T > 2) for (const e of [1, -1]) line(s, Array.from({ length: 9 }, (_, i) => { const t = a + S * reach * i / 8; return [e * at(t).w * .80, t]; }), { w: .0004 }); }
    else if (kind === 'wave') { const m = Math.round(n * 7) + 1; for (const k of T > 1 ? [1, -1] : [1]) line(s, Array.from({ length: m }, (_, i) => { const t = a + S * reach * i / (m - 1); return [k * W(t) * Math.sin(i / 7 * Math.PI), t]; }), { w: T > 2 ? .0008 : .0006 }); if (T > 2) for (let i = 0; i < n; i++) { const t = a + (i + .5) * step, p = face(s)(0, t); out.push(rivet(p.slice(0, 3), p.slice(3), .0019, { fin: i % 2 ? trim : 'gem', seg: 8 })); } }
    else if (kind === 'plume') { for (let i = 0; i < n * 2; i++) { const t = a + (i + .4) * step / 2, w = W(t) * (1 - .25 * i / (n * 2)); for (const k of [1, -1]) line(s, [[0, t + .004], [k * w * .55, t + .013], [k * w, t + .028]], { w: .0007 - .0002 * i / (n * 2) }); } line(s, [[0, a - .004], [0, a + S * reach]], { w: .0008, smoothPath: false }); }
    else if (kind === 'star') { const m = [0, 3, 4, 6, 7][T], X = [0, .5, -.35, .2, -.55, .4, -.1], P = Array.from({ length: m }, (_, i) => { const t = a + S * (.06 + .88 * i / Math.max(1, m - 1)) * Math.max(.6, reach); return [X[i] * W(t), t]; }); line(s, P, { w: .0004, smoothPath: false }); for (const [i, q] of P.entries()) { const p = face(s)(...q); out.push(...(T > 1 && i % 2 === 0 ? [cab(p.slice(0, 3), p.slice(3), .0030, { bezel: trim, seg: 12 })].flat() : [rivet(p.slice(0, 3), p.slice(3), .0024, { fin: trim, seg: 8 })])); } }
    else if (kind === 'charm') { const c = fin('lacquer', { c: '#a8241c', r: .4 }), w = W(a), o = { fin: c, groove: 0, glow: 0, lift: .0002, w: .0010 }; const t = a + .01; line(s, [[-w * .6, t], [w * .6, t + .001]], o); line(s, [[0, t - .006], [0, t + .075]], { ...o, smoothPath: false }); line(s, [[-w * .5, t + .016], [w * .5, t + .014], [-w * .4, t + .036], [w * .5, t + .046], [-w * .3, t + .064], [w * .1, t + .070]], o); if (T > 1) line(s, V(0, t + .092, w * .5, w * .15, 0, 1.6), o); if (T > 2) for (let i = 0; i < 3; i++) { const q = t + .13 + i * S * .16; line(s, [[-w * .5, q], [0, q + .008], [w * .5, q]], { w: .0006 }); line(s, [[-w * .4, q + .010], [0, q + .018], [w * .4, q + .010]], { w: .0006 }); } }
    else if (kind === 'thunder') { for (let i = 0; i < Math.max(1, n - 1); i++) { const t = a + (i + .5) * step, w = W(t) * .62; for (const k of [1, -1]) line(s, [[0, t - k * w * .1], [0, t + k * w], [k * w, t + k * w], [k * w, t - k * w * .2 + k * .002], [k * w * .42, t - k * w * .2 + k * .002], [k * w * .42, t + k * w * .5]], { w: .0006, smoothPath: false }); } }
    else if (kind === 'lotus') { for (let i = 0; i < n; i++) { const t = a + (i + .3) * step, w = W(t) * .95, h = Math.min(step * .75, .036); for (const [x, q] of [[0, 1], [.55, .74], [-.55, .74]]) line(s, [[x * w * .25, t], [x * w - w * .30 * q, t + h * q * .45], [x * w * 1.15, t + h * q], [x * w + w * .30 * q, t + h * q * .45], [x * w * .25, t]], { w: .0005 }); } }
    else if (kind === 'flame') { if (T > 1) for (let i = 0; i < n; i++) { const t = a + (i + .2) * step, w = W(t); for (const k of [1, -1]) line(s, [[k * w * .15, t], [k * w * .8, t + step * .30], [k * w * .25, t + step * .52], [k * w * .5, t + step * .86]], { w: .0006 }); } }
  });
  if (T > 3 && up[1] - up[0] > .015) both((s) => { const t = (up[0] + up[1]) / 2, w = W(t); line(s, V(0, t, w * .5, w * .12, 0, 1.4)); });
}

/* ── 套不進鞘的兵器：皮托與扣環 ── */
/** 沿刃一圈皮箍：y 高度、[l, r] 刃緣、z 半厚；朝外那面是帶扣 */
function clasp(out, y, l, r, z, h, T, metal, hide, side) {
  const c = (l + r) / 2, w = (r - l) / 2 + .0035, q = z + .0035, sh = (a, k) => { const u = Math.cos(a), v = Math.sin(a), e = .55; return [c + (w + k) * Math.sign(u) * Math.abs(u) ** e, (q + k) * Math.sign(v) * Math.abs(v) ** e]; }, B = (y0, y1, k, mat) => out.push(wrapGrid((u, v) => { const [f, p, wr] = [[0, -.0010, 0], [.08, .7, .5], [.2, 1, .1], [.8, 1, .1], [.92, .7, .5], [1, -.0010, 0]][Math.round(v * 5)], s = sh(u * TAU, p < 0 ? p : p * k); return { p: [s[0], y0 + (y1 - y0) * f, s[1]], wear: wr, ao: p < 0 ? .5 : 1 }; }, 36, 5, mat));
  B(y - h / 2, y + h / 2, .0022, hide); for (const e of [-1, 1]) B(y + e * h / 2 - .0022, y + e * h / 2 + .0022, .0034, metal); const f = -side; for (const x of [-.55, .55]) out.push(rivet([c + w * x, y, f * (q + .002)], [0, 0, f], .0034, { fin: metal })); if (T > 1) out.push(...[cab([c, y, f * (q + .0022)], [0, 0, f], .0055, { bezel: metal, sy: .8, seg: 14 })].flat());
  const g = ring(.0075, .0015, { seg: 18, rad: 6, fin: metal }); out.push(xf(g, { r: [0, 0, Math.PI / 2], p: [c, y, side * (q + .007)] }), xf(ring(.0075, .0015, { seg: 18, rad: 6, fin: metal }), { r: [Math.PI / 2, 0, 0], p: [r + .012, y, 0] })); return { back: [c, y, side * (q + .012)], hip: [r + .017, y, 0] };
}
const metalOf = (d, T) => (T ? fin('gilt', { c: d.pal.metal[0], r: .3 }) : fin('iron'));
function openHolder(id, d, T, parts, grip) {
  const S = survey(parts, d.len, id), main = [...S.set].sort((a, b) => (b.hi - b.lo) - (a.hi - a.lo)), still = S.still.map((p) => p.geo.attributes.position.array), out = [], metal = metalOf(d, T), hide = fin(id === 'liyue' ? 'leather' : 'blackleather', { c: id === 'liyue' ? '#4a3022' : '#3a2620' }), mounts = [], ys = id === 'shitou' ? [.16, .52] : id === 'liyue' ? [.26, .50] : [.10, .26]; let z = 0;
  for (const y of ys) { let best = null; for (const dy of [0, .015, -.015, .03, -.03, .045]) { const mid = id === 'wandao' ? near(main[0], y + dy) : 0; let l = 9, r = -9, q = 0; for (const { p, I } of S.tri) for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = I[i + k] * 3, b = I[i + (k + 1) % 3] * 3; if ((p[a + 1] - y - dy) * (p[b + 1] - y - dy) > 0) continue; const f = (y + dy - p[a + 1]) / (p[b + 1] - p[a + 1] || 1), x = p[a] + (p[b] - p[a]) * f; if (id === 'wandao' && Math.abs(x - mid) > .055) continue; l = Math.min(l, x); r = Math.max(r, x); q = Math.max(q, Math.abs(p[a + 2] + (p[b + 2] - p[a + 2]) * f)); } if (l < 8 && (!best || r - l < best.r - best.l - .012)) best = { l, r, q, y: y + dy }; } if (!best) continue; for (const p of still) for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1] - best.y) < .016 && p[i] > best.l - .003 && p[i] < best.r + .003) best.q = Math.min(.034, Math.max(best.q, Math.abs(p[i + 2]))); z = Math.max(z, best.q); mounts.push({ t: best.y, ...clasp(out, best.y, best.l, best.r, best.q, .030, T, metal, hide, 1) }); }
  return { raw: join(out), mouth: .2, end: .6, len: 0, t: z + .006, mounts, pivots: [], open: true, depth: 0 };
}
/** 主刃在 y 處的中線（避開旁邊的副刃） */
function near(q, y) { let l = 9, r = -9; for (const i of q.v) if (Math.abs(q.p[i * 3 + 1] - y) < .02) { l = Math.min(l, q.p[i * 3]); r = Math.max(r, q.p[i * 3]); } return l < 8 ? (l + r) / 2 : 0; }
/** 長柄：背後兩個皮套箍住柄身，貼身那面是 -Z */
function poleHolder(d, T, grip) {
  const out = [], metal = metalOf(d, T), hide = fin('leather', { c: '#46301f' }), mounts = [], R = (y) => { let m = 0; for (const e of [-.018, -.009, 0, .009, .018]) for (let i = 0; i < 8; i++) m = Math.max(m, grip.rad(y + e, i / 8 * TAU)); return m; };
  for (const y0 of [grip.y - .055, grip.y - .30]) { let y = y0, r = 9; for (const e of [0, .012, -.012, .024, -.024, .036, -.036]) { const q = R(y0 + e); if (q < r - .0015) { r = q; y = y0 + e; } } r += .0012; const c = grip.c(y), h = .034, at = (p) => xf(p, { p: [c[0], y, c[1]] }); out.push(at(loft({ prof: [[r, -h / 2], [r + .0026, -h / 2], [r + .0028, h / 2], [r, h / 2]], seg: 26, bevel: .0006, fin: hide }))); for (const e of [-1, 1]) out.push(at(loft({ prof: [[r, e * h / 2 - .0026], [r + .0042, e * h / 2 - .0026], [r + .0046, e * h / 2], [r + .0042, e * h / 2 + .0026], [r, e * h / 2 + .0026]], seg: 26, bevel: .0005, fin: metal }))); if (T > 1) out.push(...[cab([c[0], y, c[1] + r + .0028], [0, 0, 1], .0046, { bezel: metal, seg: 12 })].flat()); else out.push(rivet([c[0], y, c[1] + r + .0026], [0, 0, 1], .0034, { fin: metal })); out.push(xf(ring(.0072, .0015, { seg: 18, rad: 6, fin: metal }), { r: [0, 0, 0], p: [c[0], y, c[1] - r - .0085] })); mounts.push({ t: y, back: [c[0], y, c[1] - r - .013], hip: [c[0], y, c[1] - r - .013] }); }
  return { raw: join(out), mouth: grip.y - .1, end: grip.y + .1, len: 0, t: grip.hz, mounts, pivots: [], open: true, depth: 0 };
}
