// 握持資料：每件兵器怎麼拿、怎麼揹，以及握柄的實際斷面（手指照著它彎）。
// 兵器座標：原點在握把上緣，+Y 朝尖端，刃口朝 -X（彎刃的凸側），平面朝 ±Z。
/** 握法。S 上手時的縮放、carry 收鞘時的位置、y 主手握點（省略＝自動緊貼護手下方）、off 副手離主手多遠（負＝靠尾端）、reach 副手可滑動的範圍 */
export const HOLD = {
  sword: { S: 0.86, carry: 'back' },                                            // 劍：單手
  saber: { S: 0.86, carry: 'hip' },                                             // 刀：單手，腰側
  long: { S: 0.82, carry: 'back', two: true, off: -0.150, reach: [-0.20, -0.11] }, // 長柄刀：雙手
  glaive: { S: 0.92, carry: 'pole', y: 0.02, two: true, off: -0.34, reach: [-0.50, -0.20] }, // 大刀：雙手
  staff: { S: 0.90, carry: 'pole', y: 0.06, two: true, off: -0.36, reach: [-0.52, -0.22] },  // 棍：雙手
  cane: { S: 0.92, carry: 'pole', y: 0.06, two: true, off: -0.36, reach: [-0.52, -0.22], plant: 1.08 }, // 杖：待機時單手拄地，plant 為握處離地高度
  fist: { S: 1, carry: 'worn' },                                                // 拳套：戴著
};
const KIND = { changdao: 'long', shitou: 'long', dadao: 'glaive', xizhang: 'cane', longshou: 'cane', yulian: 'cane', zhenbi: 'cane' }, BY_CAT = { jian: 'sword', dao: 'saber', gun: 'staff', quan: 'fist' };
export const kindOf = (id, cat) => KIND[id] || BY_CAT[cat] || 'sword';

const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c); // Math.hypot 要防溢位，慢好幾倍；這裡的量級用不到
const N = 16, DY = 0.006, SIN = Array.from({ length: N }, (_, i) => Math.sin(i / N * Math.PI * 2)), COS = Array.from({ length: N }, (_, i) => Math.cos(i / N * Math.PI * 2));
/** 沿柄每 6 公釐切一刀，記下中心與 16 個方向的半徑。護環、流蘇離柄較遠，不算進去；纏在柄上的浮雕（6 公釐內）要算，手指才不會陷進去 */
export function probeGrip(geos, def, P, floats = []) {
  const kind = kindOf(P.id, def.cat), H = { ...HOLD[kind], ...def.hold }; if (kind === 'fist') return { kind, ...H };
  let lo = 9, hi = -9; for (const g of geos) { const a = g.attributes.position.array; for (let i = 1; i < a.length; i += 3) { if (a[i] < lo) lo = a[i]; if (a[i] > hi) hi = a[i]; } }
  const long = H.y !== undefined, y0 = Math.max(lo, long ? lo : -0.5), y1 = Math.min(hi, long ? 0.70 : 0.03), n = Math.floor((y1 - y0) / DY), cut = Array.from({ length: n + 1 }, () => []);
  for (const g of geos) { const a = g.attributes.position.array, I = g.index?.array, m = I ? I.length : a.length / 3; for (let i = 0; i < m; i += 3) {
    const v0 = (I ? I[i] : i) * 3, v1 = (I ? I[i + 1] : i + 1) * 3, v2 = (I ? I[i + 2] : i + 2) * 3, h0 = a[v0 + 1], h1 = a[v1 + 1], h2 = a[v2 + 1], s0 = Math.max(0, Math.ceil((Math.min(h0, h1, h2) - y0) / DY)), s1 = Math.min(n, Math.floor((Math.max(h0, h1, h2) - y0) / DY)); if (s0 > s1) continue; const v = [v0, v1, v2], ys = [h0, h1, h2]; // 絕大多數三角形跨不到任何一刀，先擋掉再配陣列
   
    for (let s = s0; s <= s1; s++) { const y = y0 + s * DY, q = []; for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; if ((ys[k] < y) === (ys[j] < y)) continue; const t = (y - ys[k]) / (ys[j] - ys[k]); q.push(a[v[k]] + (a[v[j]] - a[v[k]]) * t, a[v[k] + 2] + (a[v[j] + 2] - a[v[k] + 2]) * t); } if (q.length === 4) cut[s].push(q); } } }
  /** 從 (cx,cz) 朝第 i 個方向：最內層表面，外加緊貼其上的浮雕 */
  let buf = new Float64Array(512); const ray = (S, cx, cz, i) => { const si = SIN[i], co = COS[i], m = S.length; let n = 0, r0 = 0.05; if (buf.length < m / 4) buf = new Float64Array(m); for (let k = 0; k < m; k += 4) { const px = S[k] - cx, pz = S[k + 1] - cz, dx = S[k + 2] - S[k], dz = S[k + 3] - S[k + 1], D = co * dz - si * dx, a = px * si - pz * co; if (D > 0 ? a < -1e-6 * D || a > D * (1 + 1e-6) : a > -1e-6 * D || a < D * (1 + 1e-6)) continue; if (Math.abs(D) < 1e-12) continue; const t = (px * dz - pz * dx) / D; if (t > 1e-4) { buf[n++] = t; if (t > 0.004 && t < r0) r0 = t; } } if (!n) return NaN; let r = r0; for (let k = 0; k < n; k++) if (buf[k] > r && buf[k] <= r0 + 0.006) r = buf[k]; return r; };
  const flat = new Map(), slice = (Q, c0) => { let S = flat.get(Q); if (!S) flat.set(Q, S = Float64Array.from(Q.flat())); let [cx, cz] = c0, r; for (let it = 0; it < 3; it++) { r = COS.map((_, i) => ray(S, cx, cz, i)); const g = (a, b) => (Number.isFinite(r[a]) && Number.isFinite(r[b]) ? (r[a] - r[b]) / 2 : 0); if (it < 2) { cx += g(0, 8); cz += g(4, 12); } } const ok = r.filter(Number.isFinite); if (ok.length < 6) return null; const m = ok.reduce((a, b) => a + b, 0) / ok.length; return { x: cx, z: cz, r: Float32Array.from(r, (v) => (Number.isFinite(v) ? v : m)) }; };
  // 由柄的中段往兩端追蹤中心（柄可能是彎的）
  const mid = Math.round(((long ? H.y : -0.13) - y0) / DY), box = cut[mid].flatMap((q) => [[q[0], q[1]], [q[2], q[3]]]), at = (k) => (Math.min(...box.map((p) => p[k])) + Math.max(...box.map((p) => p[k]))) / 2, rows = []; let last = rows[mid] = slice(cut[mid], [at(0), at(1)]);
  for (const d of [1, -1]) { let q = last; for (let s = mid + d; s >= 0 && s <= n; s += d) { const p = rows[s - d * 3] || q, near = cut[s].filter((e) => hyp(e[0] - q.x, e[1] - q.z) < 0.04), mid2 = (k) => near.reduce((a, e) => a + e[k], 0) / (near.length || 1); let w = null, best = 0.3; for (const c of [[q.x, q.z], [q.x + (q.x - p.x) / 2, q.z + (q.z - p.z) / 2], [mid2(0), mid2(1)]]) { const e = slice(cut[s], c); if (!e) continue; const far = hyp(e.x - q.x, e.z - q.z), k = Math.min(...e.r) / Math.max(...e.r) - far * 12; if (far < 0.016 && k > best) { best = k; w = e; } } rows[s] = w || q; q = rows[s]; } } // 取斷面最圓、又離上一刀不遠的中心，才不會追到旁邊的藤蔓去
  for (const w of new Set(rows)) { const m = [...w.r].sort((a, b) => a - b)[N >> 1]; for (let i = 0; i < N; i++) w.r[i] = Math.min(w.r[i], m * 1.28); } // 藤蔓、繩結這類單點凸起由指腹壓住，不把整隻手撐開
  const mean = (r) => r.r.reduce((a, b) => a + b, 0) / N, R = mean(last), out = (s) => Math.max(0, ...cut[s].flatMap((q) => [hyp(q[0] - rows[s].x, q[1] - rows[s].z), hyp(q[2] - rows[s].x, q[3] - rows[s].z)]));
  let guard = 0; if (!long) { let s = mid; while (s < n && out(s) < R * 1.35 + 0.008) s++; guard = y0 + s * DY; const w = rows[s], lim = R * 1.35 + 0.008; let e = guard; for (const g of geos) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i + 1] > guard - DY * 2.5 && a[i + 1] < e && hyp(a[i] - w.x, a[i + 2] - w.z) > lim) e = a[i + 1]; } guard = e; }
  let butt = lo; if (!long) { let s = mid; while (s > 0 && out(s) < R * 1.35 + 0.006) s--; butt = y0 + s * DY; }
  let hx = 0.012, hz = 0.008; for (const g of geos) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) if (a[i + 1] > (long ? -0.6 : 0) && a[i + 1] < 0.6) { hx = Math.max(hx, Math.abs(a[i])); hz = Math.max(hz, Math.abs(a[i + 2])); } } // 半寬、半厚：揹著時離衣服多遠、長髮要讓多寬
  let plant; if (H.plant) { const want = lo + H.plant / H.S, bump = (y) => { let m = 0; for (let s = Math.max(0, Math.round((y - 0.045 - y0) / DY)); s <= Math.min(n, (y + 0.045 - y0) / DY); s++) m = Math.max(m, out(s)); for (const [a, b] of floats) if (a < y + 0.05 && b > y - 0.05) m += 0.03; return m; }; let best = 9; for (let d = 0; d <= 0.10; d += 0.01) for (const y of [want + d, want - d]) { const e = bump(y) + d * 0.08; if (e < best) { best = e; plant = y; } } } // 拄杖時握在附近最光滑的一段，避開葉片與環
  return makeGrip({ kind, ...H, plant, hx: Math.min(hx, 0.13), hz: Math.min(hz, 0.05), y: long ? H.y : Math.max(guard - 0.047 / H.S, (guard + butt) / 2 - 0.004), guard, butt, lo, y0, rows, R });
}
/** 查表：r(y, x, z) 該處柄面到中心的距離；c(y) 中心 */
function makeGrip(g) {
  const row = (y) => { const t = Math.min(g.rows.length - 1.001, Math.max(0, (y - g.y0) / DY)), i = Math.floor(t); return [g.rows[i], g.rows[i + 1] || g.rows[i], t - i]; };
  const sample = (r, a) => { const t = ((a / (Math.PI * 2)) % 1 + 1) % 1 * N, i = Math.floor(t), f = t - i; return r[i % N] * (1 - f) + r[(i + 1) % N] * f; };
  g.c = (y) => { const [a, b, f] = row(y); return [a.x + (b.x - a.x) * f, a.z + (b.z - a.z) * f]; };
  g.rad = (y, ang) => { const [a, b, f] = row(y); return sample(a.r, ang) * (1 - f) + sample(b.r, ang) * f; };
  /** 兵器座標中的一點離柄面多遠（負＝在柄裡） */
  g.dist = (x, y, z) => { const [a, b, f] = row(y), dx = x - (a.x + (b.x - a.x) * f), dz = z - (a.z + (b.z - a.z) * f), t = Math.atan2(dz, dx); return hyp(dx, dz) - (sample(a.r, t) * (1 - f) + sample(b.r, t) * f); };
  return g;
}
