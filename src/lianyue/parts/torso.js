// 軀幹：頸/胸口/肩/上臂皮膚、交領無袖上衣、立領短披、背部如意披肩領、藏青腰封。
// 作法：先由 bodySDF 生成「一張」共用底網格，每層布 = 底網格沿法線外推 + 以隱函數裁邊 → 各層拓撲一致，永不互相穿插。
// 正/背視圖座標直接以公尺書寫（X 左右、Y 高度），皆量自設定圖。

const SEAM_Z = -0.020; // 側縫 / 肩線（前後片分界）
// ---- 設定圖量測曲線（右半 |x|，左右鏡射）----
const YOKE = [[0, 1.390], [0.0045, 1.3735], [0.0167, 1.355], [0.035, 1.3375], [0.0583, 1.3195], [0.085, 1.304], [0.108, 1.292], [0.135, 1.280]]; // 短披前下緣
const WRAP = [[0.135, 1.345], [0.100, 1.330], [0.066, 1.3140], [0.0383, 1.2995], [0.0125, 1.2820], [-0.005, 1.2670], [-0.020, 1.2490], [-0.0333, 1.2290], [-0.0435, 1.2090], [-0.051, 1.1900], [-0.058, 1.150]]; // 上層左襟邊
const UNDER = [[-0.135, 1.345], [-0.100, 1.330], [-0.066, 1.3140], [-0.0383, 1.2995], [-0.0125, 1.2820], [0.005, 1.2670], [0.03, 1.243], [0.06, 1.205]]; // 下層右襟邊
const INNER = [[0, 1.2935], [0.018, 1.3020], [0.038, 1.3105], [0.058, 1.3165], [0.080, 1.3190], [0.135, 1.322]]; // 青色襯領（心形）
// 背部披肩領下緣：尖角處分段
const CAPE = [
  [[0.1295, 1.3920], [0.1225, 1.3745], [0.1070, 1.3560], [0.090, 1.3465], [0.0725, 1.3420]],
  [[0.0725, 1.3420], [0.0665, 1.3300], [0.0535, 1.3190], [0.0335, 1.3140], [0.0165, 1.3180], [0.0075, 1.3280], [0.0068, 1.3380], [0.0115, 1.3422], [0.0200, 1.3425]],
  [[0.0200, 1.3425], [0, 1.3645]],
];

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, anat, kit, PAL, toon } = ctx;
  const { bodySDF } = anat, { smooth, clamp, lerp } = kit;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // ───────── 2D 工具 ─────────
  const spline = (pts, n = 40) => { const c = new GX.CatmullRomCurve3(pts.map((p) => new GX.Vector3(p[0], p[1], 0)), false, 'centripetal'); return c.getSpacedPoints(n).map((p) => [p.x, p.y]); };
  /** 到折線的有號距離；行進方向左側為正 */
  const lineDist = (poly) => { const m = poly.length - 1, A = new Float64Array(m * 5); for (let i = 0; i < m; i++) { const [ax, ay] = poly[i], dx = poly[i + 1][0] - ax, dy = poly[i + 1][1] - ay; A.set([ax, ay, dx, dy, 1 / (dx * dx + dy * dy)], i * 5); }
    let x0 = NaN, y0 = NaN, v0 = 0, x1 = NaN, y1 = NaN, v1 = 0; // 同一點常被連續查詢 → 記住最近兩次
    return (x, y) => { if (x === x0 && y === y0) return v0; if (x === x1 && y === y1) return v1; let best = 1e9, s = 1; for (let k = 0; k < A.length; k += 5) { const px = x - A[k], py = y - A[k + 1], dx = A[k + 2], dy = A[k + 3]; let t = (px * dx + py * dy) * A[k + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - dx * t, ey = py - dy * t, d = ex * ex + ey * ey; if (d < best - 1e-12) { best = d; s = dx * py - dy * px >= 0 ? 1 : -1; } } x1 = x0; y1 = y0; v1 = v0; x0 = x; y0 = y; return (v0 = s * Math.sqrt(best)); }; };
  /** 到封閉多邊形的有號距離；內部為正 */
  const polyDist = (poly) => { const D = lineDist([...poly, poly[0]]); return (x, y) => { let inn = false; for (let i = 0, n = poly.length; i < n; i++) { const a = poly[i], b = poly[i + 1 === n ? 0 : i + 1]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inn = !inn; } const d = Math.abs(D(x, y)); return inn ? d : -d; }; };
  const lut = (rows) => (x) => { if (x <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) { const a = rows[i - 1], b = rows[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return rows[rows.length - 1][1]; };

  const yokeL = spline(YOKE, 32), dYoke = lineDist(yokeL), wrapL = spline(WRAP, 34), dWrap = lineDist(wrapL), underL = spline(UNDER, 26), dUnder = lineDist(underL), dInner = lineDist(spline(INNER, 22));
  const capeR = CAPE.map((s, i) => (i === 2 ? s : spline(s, i ? 18 : 10))), capeHalf = [...capeR[0], ...capeR[1].slice(1), ...capeR[2].slice(1)];
  const capeEdge = [...capeHalf, ...capeHalf.slice(0, -1).reverse().map(([x, y]) => [-x, y])], capePoly = [...capeEdge, [-0.15, 1.45], [0.15, 1.45]], dCape = polyDist(capePoly);

  // ───────── 共用底網格 ─────────
  const CELL = 0.0110, XB = CELL * 18; // 格點對稱於 x=0；|x|>XB 的上臂另以簡單管面接上（袖內）
  const base = await kit.fromSDFLazy(rest, bodySDF, [[-XB, 1.1585, -0.112], [XB + 1e-6, 1.4525, 0.128]], CELL);
  await rest();
  const BP = base.attributes.position.array, BN = base.attributes.normal.array, BI = base.index.array, NV = BP.length / 3;
  const vP = [], vN = [], vS = [], vC = []; /* 位置、原法線、低頻法線、布料著色法線 */ for (let i = 0; i < NV; i++) { vP.push([BP[i * 3], BP[i * 3 + 1], BP[i * 3 + 2]]); vN.push([BN[i * 3], BN[i * 3 + 1], BN[i * 3 + 2]]); }
  { // 平滑法線：讓卡通明暗交界俐落（動畫角色常規作法）
    let S = vP.map((p) => norm([0, 1, 2].map((k) => { const a = p.slice(), b = p.slice(); a[k] += 0.013; b[k] -= 0.013; return bodySDF(a) - bodySDF(b); }))); // 大步距梯度 = 低頻法線
    for (let it = 0; it < 3; it++) { const O = new Float64Array(NV * 3); S.forEach((n, i) => { for (let k = 0; k < 3; k++) O[i * 3 + k] = n[k]; }); for (let i = 0; i < BI.length; i += 3) for (let q = 0; q < 3; q++) { const a = BI[i + q], n = S[BI[i + (q + 1) % 3]], m = S[BI[i + (q + 2) % 3]]; for (let k = 0; k < 3; k++) O[a * 3 + k] += (n[k] + m[k]) * 0.3; } S = S.map((_, i) => norm([O[i * 3], O[i * 3 + 1], O[i * 3 + 2]])); }
    for (const n of S) vS.push(n);
    // 肩背與側身朝橢球法線靠攏：明暗交界線才會是乾淨的弧
    S.forEach((n, i) => { const [x, y, z] = vP[i], a = 0.8 * smooth(1.325, 1.350, y), b = 0.6 * smooth(0.07, 0.10, Math.abs(x)) * smooth(1.33, 1.30, y), e = norm([x / 0.040, (y - 1.332) / 0.0036, (z + 0.018) / 0.0025]), t = norm([x / 0.0121, (y - 1.25) / 0.05, z / 0.0064]); vC.push(norm([0, 1, 2].map((k) => n[k] * (1 - a - b) + e[k] * a + t[k] * b))); });
  }

  // ───────── 袖襱（armhole）隱函數：>0 = 衣身側 ─────────
  await rest();
  const AY = 1.318, AZ = -0.022;
  const gArm = (p, grow = 0) => {
    const ax = Math.abs(p[0]), dy = p[1] - AY, dz = p[2] - AZ, r = Math.hypot(dy, dz, Math.max(0, 0.116 - ax) * 3.0) || 1e-6, s = -dy / r, w = smooth(0.05, 0.75, s);
    const top = smooth(0.2, 0.95, -s), Xc = lerp(dz > 0 ? 0.1085 : 0.112, 0.1225, top), Rc = 0.054 + 0.020 * Math.pow(clamp((s - 0.35) / 0.65), 1.5);
    return (1 - w) * (Xc + grow - ax) + w * (r - Rc + grow) ;
  };

  // ───────── 裁片 ─────────
  /** 由底網格裁出一片布。g(p)>0 保留；off(p,n) 外推量；rim(p) 決定哪些邊要做厚度；levels 邊界細分次數 */
  // 細分與裁切點都在三角形邊上線性內插 → 不同細分層級相接也不會有裂縫
  function sheet({ g, off, uv, thick = 0.002, rim = () => true, levels = 0, minLv = () => 0, roi = null }) {
    const P = [], N = [], G = [], map = new Map(), O = typeof off === 'function' ? off : () => off;
    const vert = (b, n, ns, p = add(b, n, O(b, n))) => { P.push(p); N.push(ns); G.push(clamp(g(p, b), -1, 1)); B.push(b); R.push(n); return P.length - 1; }, B = [], R = [];
    const src = (i) => { let k = map.get(i); if (k === undefined) { k = vert(vP[i], vS[i], vC[i]); map.set(i, k); } return k; };
    const mids = new Map(), mid = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mids.get(k); if (m === undefined) { m = vert(B[a].map((v, i) => (v + B[b][i]) / 2), norm(add(R[a], R[b])), norm(add(N[a], N[b])), P[a].map((v, i) => (v + P[b][i]) / 2)); mids.set(k, m); } return m; };
    const cuts = new Map(), cut = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = cuts.get(k); if (m === undefined) { if (a > b) [a, b] = [b, a]; const mx = (X, t) => X[a].map((v, i) => lerp(v, X[b][i], t)), at = (t) => [mx(B, t), norm(mx(R, t)), norm(mx(N, t)), mx(P, t)]; let lo = 0, hi = 1, ga = G[a], gb = G[b], t = ga / (ga - gb); for (let i = 0; i < 3; i++) { const q = at(t), v = g(q[3], q[0]); if (v > 0 === ga > 0) { lo = t; ga = v; } else { hi = t; gb = v; } t = lo + (hi - lo) * clamp(ga / (ga - gb || 1), 0.05, 0.95); } m = vert(...at(t)); G[m] = 0; cuts.set(k, m); } return m; };
    const idx = [], next = new Map(), prev = new Set();
    const emit = (a, b, c, lv) => {
      const T = [a, b, c]; if (lv > 0) { let near = false; for (let i = 0; i < 3 && !near; i++) { const u = T[i], v = T[(i + 1) % 3], l = Math.hypot(...sub(P[u], P[v])); if (G[u] > 0 !== G[v] > 0 || Math.min(Math.abs(G[u]), Math.abs(G[v])) < l * 0.55) near = true; } if (near && lv > Math.max(minLv(P[a]), minLv(P[b]), minLv(P[c]))) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); emit(a, x, z, lv - 1); emit(x, b, y, lv - 1); emit(z, y, c, lv - 1); emit(x, y, z, lv - 1); return; } }
      const inn = T.filter((i) => G[i] > 0).length; if (!inn) return; if (inn === 3) { idx.push(a, b, c); return; }
      const poly = []; let ex = -1, en = -1; for (let i = 0; i < 3; i++) { const u = T[i], v = T[(i + 1) % 3]; if (G[u] > 0) poly.push(u); if (G[u] > 0 !== G[v] > 0) { const m = cut(u, v); poly.push(m); G[u] > 0 ? (ex = m) : (en = m); } }
      for (let i = 1; i < poly.length - 1; i++) idx.push(poly[0], poly[i], poly[i + 1]); next.set(ex, en); prev.add(en);
    };
    const inR = roi && vP.map(roi);
    for (let i = 0; i < BI.length; i += 3) if (!roi || inR[BI[i]] || inR[BI[i + 1]] || inR[BI[i + 2]]) emit(src(BI[i]), src(BI[i + 1]), src(BI[i + 2]), levels);
    // 邊界串成有序折線（內側在行進左側）
    const loops = [], seen = new Set(); const walk = (s) => { const L = []; let q = s; while (q !== undefined && !seen.has(q)) { seen.add(q); L.push({ p: P[q], n: N[q] }); q = next.get(q); } if (L.length > 2) { L.closed = q === s; loops.push(L); } };
    for (const s of next.keys()) if (!prev.has(s)) walk(s); for (const s of next.keys()) if (!seen.has(s)) walk(s);
    // 厚度封邊
    const used = new Map(), oP = [], oN = [], oU = [], oI = [], put = (p, n, src) => { oP.push(...p); oN.push(...n); oU.push(...uv(src, n)); return oP.length / 3 - 1; };
    for (const i of idx) { let k = used.get(i); if (k === undefined) { k = put(P[i], N[i], P[i]); used.set(i, k); } oI.push(k); }
    if (thick) for (const [a, b] of next) { if (!rim(P[a]) || !rim(P[b])) continue; const t = norm(sub(P[b], P[a])), o = cross(t, R[a]).map((v) => v), A = add(P[a], R[a], -thick), D = add(P[b], R[b], -thick); const i0 = put(P[a], o, P[a]), i1 = put(P[b], o, P[b]), i2 = put(A, o, P[a]), i3 = put(D, o, P[b]); oI.push(i0, i2, i1, i1, i2, i3); }
    const geo = new GX.BufferGeometry(); geo.setAttribute('position', new GX.Float32BufferAttribute(oP, 3)); geo.setAttribute('normal', new GX.Float32BufferAttribute(oN, 3)); geo.setAttribute('uv', new GX.Float32BufferAttribute(oU, 2)); geo.setIndex(oI);
    return { geo, loops };
  }
  /** 取出邊界中符合條件的連續段，等距重取樣並去鋸齒 */
  function runs(loops, ok, step = 0.005, it = 3) {
    const out = []; for (const L of loops) { const n = L.length; let st = 0; if (L.closed) { while (st < n && ok(L[st].p)) st++; if (st === n) { out.push(Object.assign(L.slice(), { closed: true })); continue; } } let cur = []; for (let i = 0; i <= n; i++) { const q = i < n || L.closed ? L[(i + st) % n] : null; if (q && ok(q.p)) cur.push(q); else { if (cur.length > 2) out.push(cur); cur = []; } } if (cur.length > 2 && out[out.length - 1] !== cur) out.push(cur); }
    return out.map((L) => resample(L, step, it));
  }
  function resample(L, step = 0.005, it = 3) {
    const cl = !!L.closed, A = cl ? [...L, L[0]] : L, d = [0]; for (let i = 1; i < A.length; i++) d.push(d[i - 1] + Math.hypot(...sub(A[i].p, A[i - 1].p))); const tot = d[d.length - 1], m = Math.max(3, Math.round(tot / step)); let o = [], j = 0;
    for (let i = 0; i < (cl ? m : m + 1); i++) { const s = (i / m) * tot; while (j < d.length - 2 && d[j + 1] < s) j++; const t = clamp((s - d[j]) / (d[j + 1] - d[j] || 1)); o.push({ p: A[j].p.map((v, k) => lerp(v, A[j + 1].p[k], t)), n: norm(A[j].n.map((v, k) => lerp(v, A[j + 1].n[k], t))) }); }
    for (let k = 0; k < it * 2; k++) { const w = k % 2 ? -0.265 : 0.25; o = o.map((q, i) => { if (!cl && (i === 0 || i === o.length - 1)) return q; const a = o[(i - 1 + o.length) % o.length], b = o[(i + 1) % o.length]; return { p: q.p.map((v, z) => v * (1 - 2 * w) + (a.p[z] + b.p[z]) * w), n: norm(q.n.map((v, z) => v * 0.5 + (a.n[z] + b.n[z]) * 0.25)) }; }); } // Taubin：去鋸齒而不縮水
    o.closed = cl; return o;
  }
  /** 扁平滾邊條：沿折線（含尖角斜接）掃出倒角截面。hw 半寬、h 凸起、d 埋入深度、shift 往行進左側平移 */
  function band(L, { hw = 0.0035, h = 0.0013, d = 0.002, shift = 0, taper = 0, uv = null, wide = null } = {}) {
    const cl = !!L.closed, n = L.length, sec = [[-1, -d, -1, 0.1], [-0.84, h, -0.42, 0.9], [0.84, h, 0.42, 0.9], [1, -d, 1, 0.1]], K = sec.length, pos = [], nor = [], U = [], idx = [], tan = [];
    for (let i = 0; i < n; i++) {
      const q = L[i], a = cl ? L[(i - 1 + n) % n] : L[Math.max(0, i - 1)], b = cl ? L[(i + 1) % n] : L[Math.min(n - 1, i + 1)], t0 = norm(sub(q.p, a.p)), t1 = norm(sub(b.p, q.p)), A = i || cl ? t0 : t1, B = i < n - 1 || cl ? t1 : t0; let T = norm(add(A, B)); const side = norm(cross(q.n, T)), m = Math.min(2.6, 1 / Math.max(0.3, Math.abs(T[0] * A[0] + T[1] * A[1] + T[2] * A[2])));
      const k = taper && !cl ? Math.min(1, Math.min(i, n - 1 - i) / taper + 0.12) : 1;
      const kw = wide ? wide(q.p) : 1; for (const [s, y, ns, ny] of sec) { pos.push(...add(add(q.p, side, (s * hw * k + shift) * m * kw), q.n, y)); nor.push(...norm(add(side.map((v) => v * ns), q.n, ny))); U.push(...(uv || [0.5, i / n])); tan.push(...T); }
    }
    const M = cl ? n : n - 1; for (let i = 0; i < M; i++) for (let k = 0; k < K - 1; k++) { const a = i * K + k, b = a + 1, c = ((i + 1) % n) * K + k, e = c + 1; idx.push(a, c, b, b, c, e); }
    if (!cl) for (const [i, f] of [[0, 1], [n - 1, 0]]) for (let k = 1; k < K - 1; k++) { const o = i * K; f ? idx.push(o, o + k, o + k + 1) : idx.push(o, o + k + 1, o + k); }
    const gx = new GX.BufferGeometry(); gx.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); gx.setAttribute('normal', new GX.Float32BufferAttribute(nor, 3)); gx.setAttribute('uv', new GX.Float32BufferAttribute(U, 2)); gx.setAttribute('aTan', new GX.Float32BufferAttribute(tan, 3)); gx.setIndex(idx); return gx;
  }

  // ───────── 貼圖：左半 = 正視投影、右半 = 背視投影 ─────────
  const TW = 0.29, TX = 0.145, TY = 1.165;
  const uvF = (p) => [((p[0] + TX) / TW) * 0.5, (p[1] - TY) / TW], uvB = (p) => [0.5 + ((TX - p[0]) / TW) * 0.5, (p[1] - TY) / TW];
  const PX = 1280, C = (x, y) => [((x + TX) / TW) * PX, (1 - (y - TY) / TW) * PX], mm = (PX / TW) / 1000; // 每公釐像素
  const clothTex = drawCloth(ctx, { PX, C, mm, wrapL: spline(WRAP, 240), underL: spline(UNDER, 240), capeEdge, yokeL });
  // 純色 texel：右上角色票（見 drawCloth）
  const SW = (i) => [0.5 + (8 + i * 16) / (2 * PX), 1 - 8 / PX];
  const mCloth = toon({ name: 'torso_cloth', kind: 'silk', map: clothTex.map, mask: clothTex.mask, spec: '#121216', shade: '#d2d3e5', shade2: '#bcbed8', thr2: -0.10, soft: 0.03,
    // 胸下陰影：以靜止姿勢的方位角解析計算（不受網格與投影貼圖影響）。左右各一道淺弧：中央高、胸下最低、往側縫收掉；
    // 上緣柔和（約 ±6 mm）、往下漸淡，讀起來是形體的轉折而不是一塊色帶
    hook: { shade: `if (vUv.y < .985 && vO.y < 1.29 && vO.z > -.02) { float th = abs(atan(vO.x, vO.z - .006)); float ys = 1.2330 + .0095 * cos(6.2832 * min(th, 1.0)) + .020 * max(th - 1.0, 0.), d = ys - vO.y;
      float k = smoothstep(-.0065, .0065, d) * mix(1., .30, smoothstep(.006, .040, d)) * (.45 + .55 * smoothstep(.02, .30, th)) * (1. - smoothstep(.80, 1.30, th));
      lit *= 1. - .62 * k; }` } });
  const mGold = toon({ name: 'gold', kind: 'metal', color: PAL.gold });
  const mSkin = toon({ name: 'torso_skin', kind: 'skin', color: PAL.skin, hook: {
    vmain: '{ float bz = .026 * smoothstep(.195, .225, abs(vO.x)); vec4 q2 = projectionMatrix * (pView - vec4(0., 0., bz, 0.)); gl_Position.z = q2.z / q2.w * gl_Position.w; }', // 袖內上臂：深度略退，折肘或揮袖時不會透出袖面
    shade: 'float nk = smoothstep(1.3935, 1.3955, vO.y - abs(vO.x) * .02) * smoothstep(.062, .058, abs(vO.x)); lit *= 1. - nk; deep = mix(deep, 1., nk);' } }); // nk：頷下與領口內的固定陰影

  // ───────── 皮膚 ─────────
  const front = (p) => p[2] > SEAM_Z;
  // 袖襱附近減輕上臂權重、改掛鎖骨：抬手/前伸時布邊不會被扯進胸口；皮膚離布邊 3.5cm 後回到標準權重（與袖子一致）
  const soften = (p, k) => { const w = anat.bodyWeights(p), i = w.findIndex(([b]) => b.endsWith('upperArm')); if (i < 0 || k >= 1) return w;
    const [arm, a] = w[i], sh = arm.replace('upperArm', 'shoulder'), r = w.filter(([b], j) => j !== i && b !== sh), old = w.find(([b]) => b === sh)?.[1] || 0; return [...r, [arm, a * k], [sh, old + a * (1 - k)]]; };
  const wCloth = (p) => soften(p, 0.28), wSkin = (p) => soften(p, lerp(0.28, 1, smooth(0.004, -0.035, gArm(p))));
  const skinKeep = (p) => { const ax = Math.abs(p[0]); if (p[1] > (p[2] > -0.012 ? 1.384 : 1.412) && ax < 0.06) return true; if (gArm(p) < 0.010) return true; return front(p) && ax < 0.10 && dYoke(ax, p[1]) < 0.010 && dInner(ax, p[1]) > -0.010; };
  {
    const id = [], used = new Map(), P = [], N = [], U = []; for (let i = 0; i < BI.length; i += 3) { const t = [BI[i], BI[i + 1], BI[i + 2]]; if (!t.some((k) => skinKeep(vP[k]))) continue; for (const k of t) { let m = used.get(k); if (m === undefined) { m = P.length / 3; used.set(k, m); const s = 0.0022 * smooth(1.4425, 1.4465, vP[k][1]); P.push(...add(vP[k], vN[k], -s)); N.push(...norm(add(vN[k], vS[k], 5))); U.push(0, 0); } id.push(m); } }
    const g0 = new GX.BufferGeometry(); g0.setAttribute('position', new GX.Float32BufferAttribute(P, 3)); g0.setAttribute('normal', new GX.Float32BufferAttribute(N, 3)); g0.setAttribute('uv', new GX.Float32BufferAttribute(U, 2)); g0.setIndex(id);
    const armT = kit.grid((u, v) => { const x = lerp(XB - 0.020, 0.302, v), [cy, cz, ry, rz] = anat.armAt(x), a = u * Math.PI * 2, o = v ? 0 : -0.0012; return [x, cy + Math.cos(a) * (ry + o), cz + Math.sin(a) * (rz + o)]; }, 16, 4, { closedU: true });
    const g = kit.merge([g0, armT, kit.mirrorX(armT)]);
    rig.add(g, mSkin, { skin: wSkin, outlineScale: (p) => (Math.abs(p[0]) > XB - 0.021 ? 0.05 : 1), name: 'torso_skin', shade: (p, i, uv, n) => { const ax = Math.abs(p[0]); return 1 - 0.10 * smooth(0.012, 0.0, gArm(p)) * smooth(1.33, 1.28, p[1]) * smooth(0.13, 0.11, ax); } });
  }

  // ───────── 上衣各片 ─────────
  const baseY = (th) => lerp(1.3850, 1.3990, smooth(0, 1.3, Math.abs(th))) + 0.002 * smooth(2, 3.1, Math.abs(th)); // 立領根線
  const root = (p) => baseY(Math.atan2(p[0], p[2] + 0.016)) + 0.0012 - p[1];
  const bust = (p) => 0.0040 * smooth(0.060, 0.005, Math.hypot((Math.abs(p[0]) - 0.047) * 0.8, p[1] - 1.256)) * smooth(0.02, 0.07, p[2]); // 布料繃出的飽滿量
  const sink = (p) => 0.0020 * smooth(1.205, 1.196, p[1]) * smooth(0.058, 0.046, Math.abs(p[0])) * sideK(p); // 腰前讓位給青色襯布
  const low = (p) => smooth(1.205, 1.235, p[1]), sideK = (p) => smooth(SEAM_Z, 0.03, p[2]);
  const under = (p) => 0.0021 * smooth(0, 0.008, dYoke(Math.abs(p[0]), p[1])) * smooth(1.27, 1.285, p[1]) * sideK(p); // 短披蓋住的邊沉下去，描邊才不會透出細線
  const offBack = 0.0034, offR = (p) => offBack + bust(p) - sink(p) - 0.0014 * smooth(0, 0.005, dWrap(p[0], p[1])) * sideK(p) - 0.7 * under(p), offL = (p) => offBack + bust(p) - sink(p) + (0.0008 + 0.0011 * low(p)) * sideK(p) - under(p);
  const yokeOff = (p) => lerp(0.0052, 0.0078, front(p) ? sideK(p) : 0) + bust(p) * 0.8;
  const notArm = (p) => gArm(p) > 0.0012, notSeam = (p) => Math.abs(p[2] - SEAM_Z) > 0.0006;
  const seamLv = (p) => (p[2] < SEAM_Z + 0.014 ? 1 : 0); // 側縫兩邊取相同頂點
  const hem = (p) => p[1] - lerp(1.152, 1.178, smooth(0.020, 0.050, Math.abs(p[0]))); // 塞進腰封即可
  const none = () => false; // 邊緣都被滾邊蓋住，不需封邊
  await rest();
  const back = sheet({ off: (p) => (p[0] > 0 ? offL(p) : offR(p)), uv: uvB, roi: (p) => p[2] < 0, g: (p) => Math.min(SEAM_Z - p[2], gArm(p) - 0.0028, 0.012 - dCape(p[0], p[1]), 1.395 - p[1], hem(p)), rim: none });
  const edgeLv = (p) => (seamLv(p) || Math.abs(gArm(p)) < 0.012 || (dYoke(Math.abs(p[0]), p[1]) > 0.002 && Math.abs(dWrap(p[0], p[1])) > 0.01 && Math.abs(dUnder(p[0], p[1])) > 0.01) || p[1] < 1.186 ? 1 : 0);
  await rest();
  const left = sheet({ off: offL, uv: uvF, levels: 1, minLv: edgeLv, roi: front, g: (p) => Math.min(p[2] - SEAM_Z, gArm(p) - 0.0028, dWrap(p[0], p[1]), 0.009 - dYoke(Math.abs(p[0]), p[1]), hem(p)), rim: none });
  await rest();
  const right = sheet({ off: offR, uv: uvF, levels: 1, minLv: (p) => (edgeLv(p) || dWrap(p[0], p[1]) > 0.004 ? 1 : 0), roi: front, g: (p) => Math.min(p[2] - SEAM_Z, gArm(p) - 0.0028, -dUnder(p[0], p[1]), 0.012 - dWrap(p[0], p[1]), 0.009 - dYoke(Math.abs(p[0]), p[1]), hem(p)), rim: none });
  await rest();
  const inner = sheet({ off: 0.0022, uv: () => SW(1), thick: 0.0015, levels: 2, minLv: (p) => (Math.abs(p[0]) > 0.010 || dInner(Math.abs(p[0]), p[1]) < -0.006 ? 2 : 0), roi: (p) => p[2] > 0 && p[1] > 1.22 && Math.abs(p[0]) < 0.11, rim: (p) => Math.abs(dInner(Math.abs(p[0]), p[1])) < 0.001, g: (p) => Math.min(p[2] - 0.02, -dInner(Math.abs(p[0]), p[1]), 0.012 - dWrap(p[0], p[1]), 0.012 + dUnder(p[0], p[1]), 0.006 - dYoke(Math.abs(p[0]), p[1])) });
  const T = lut([[0, 1.389], [0.0012, 1.396], [0.005, 1.4070], [0.015, 1.4230], [0.0235, 1.4320], [0.032, 1.4385], [0.05, 1.45]]); // 立領前緣
  const yokeF = sheet({ off: yokeOff, uv: uvF, levels: 1, minLv: (p) => (seamLv(p) || (gArm(p) < 0.012 && dYoke(Math.abs(p[0]), p[1]) > 0.016) ? 1 : 0), roi: (p) => front(p) && p[1] > 1.265, g: (p) => Math.min(p[2] - SEAM_Z, gArm(p) - 0.0028, dYoke(Math.abs(p[0]), p[1]), T(Math.abs(p[0])) - p[1], root(p)), rim: none });
  const yokeB = sheet({ off: yokeOff, uv: () => SW(0), roi: (p) => p[1] > 1.36 && p[2] < 0, g: (p) => Math.min(SEAM_Z - p[2], p[2] - SEAM_Z + 0.013, gArm(p) - 0.0028, root(p), p[1] - 1.374), rim: none });
  const capeOff = (p) => 0.0064 + 0.0028 * smooth(SEAM_Z - 0.002, SEAM_Z - 0.026, p[2]) * smooth(1.402, 1.385, p[1]); // 肩線處服貼、往背後微浮起
  await rest();
  const cape = sheet({ off: capeOff, uv: uvB, levels: 1, minLv: (p) => (p[1] > 1.378 && p[2] < SEAM_Z - 0.022 ? 1 : 0), thick: 0.0050, rim: none, roi: (p) => p[2] < 0 && p[1] > 1.29, g: (p) => { const a = dCape(p[0], p[1]), b = SEAM_Z - 0.001 - p[2], h = Math.max(0.014 - Math.abs(a - b), 0) / 0.014; return Math.min(Math.min(a, b) - (Math.abs(p[0]) > 0.09 ? h * h * 0.0035 : 0), root(p)); } }); // 肩尖圓角

  // 布料陰影：胸下柔和的一道、短披下緣投影、側腰
  rig.add(kit.merge([back.geo, left.geo, right.geo]), mCloth, { skin: wCloth, name: 'torso_bodice', outlineScale: (p) => (p[2] > SEAM_Z ? lerp(1, 0.05, smooth(0.001, 0.005, dYoke(Math.abs(p[0]), p[1]))) : lerp(1, 0.05, smooth(0.002, 0.008, dCape(p[0], p[1])))) });
  rig.add(inner.geo, mCloth, { skin: wCloth, name: 'torso_inner', shade: 0.97, outlineScale: (p) => lerp(1, 0.05, smooth(0, 0.004, dYoke(Math.abs(p[0]), p[1]))) });
  await rest();
  rig.add(kit.merge([yokeF.geo, yokeB.geo]), mCloth, { skin: wCloth, name: 'torso_yoke', shade: (p) => 1 - 0.30 * smooth(1.392, 1.404, p[1]) });
  rig.add(cape.geo, mCloth, { skin: wCloth, name: 'torso_cape' });

  // ───────── 金邊 / 青邊 ─────────
  const gold = [], teal = [];
  const near = (f, e = 0.0012) => (p) => Math.abs(f(p)) < e;
  for (const L of runs(left.loops, (p) => near((q) => dWrap(q[0], q[1]))(p) && notArm(p) && hem(p) > 0.001, 0.0068)) teal.push(band(L, { hw: 0.0037, h: 0.0021, d: 0.0024, shift: 0.0033, uv: SW(2) }));
  for (const L of runs(right.loops, (p) => near((q) => dUnder(q[0], q[1]))(p) && notArm(p) && dWrap(p[0], p[1]) < 0.004, 0.0068)) teal.push(band(L, { hw: 0.0037, h: 0.0017, d: 0.0020, shift: 0.0033, uv: SW(2) }));
  for (const L of runs(yokeF.loops, (p) => near((q) => dYoke(Math.abs(q[0]), q[1]))(p) && root(p) > 0.0035 && gArm(p) > 0.0046, 0.0068)) gold.push(band(L, { hw: 0.0033, h: 0.0013, d: 0.003, shift: 0.0026 }));
  // 袖襱金邊（以整圈底網格裁切，跨越各片）
  const hole = sheet({ roi: (p) => Math.abs(gArm(p)) < 0.03, off: (p) => 0.0056 - 0.0020 * smooth(1.342, 1.360, p[1]) * (1 - sideK(p)) + 0.0030 * smooth(1.285, 1.305, p[1]) * sideK(p), uv: () => [0, 0], thick: 0, g: (p) => gArm(p) });
  for (const L of runs(hole.loops, () => true, 0.0076, 12)) gold.push(band(L, { hw: 0.0036, h: 0.0017, d: 0.0060, shift: 0.0026 }));
  // 披肩領金邊：直接用解析曲線投影，尖角才銳利
  const onBack = (x, y, o) => anat.hitBack(x, y, o) || null;
  const inHalf = [...capeR[1].slice(0, -1).filter(([x, y]) => Math.hypot(x - 0.02, y - 1.3425) > 0.0070), ...capeR[2]], capeIn = [...inHalf, ...inHalf.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  const extend = (L, a, b) => { const n = L.length, d0 = norm(sub(L[0].p, L[1].p)), d1 = norm(sub(L[n - 1].p, L[n - 2].p)); if (a) L[0] = { p: add(L[0].p, d0, a), n: L[0].n }; if (b) L[n - 1] = { p: add(L[n - 1].p, d1, b), n: L[n - 1].n }; return L; };
  const capePts = capeIn.map(([x, y]) => { const q = onBack(x, y, 0.008); return q && onBack(x, y, capeOff(q.p)); }).filter(Boolean);
  gold.push(band(extend(capePts, 0.0040, 0.0040), { hw: 0.0036, h: 0.0019, d: 0.0056, shift: -0.0028 }));
  // 外弧 → 肩尖 → 沿肩線收細到領根，一條連續滾邊
  const ridge = (p) => lerp(1, 0.42, smooth(SEAM_Z - 0.012, SEAM_Z - 0.003, p[2]));
  for (const L of runs(cape.loops, (p) => Math.abs(p[0]) > 0.0738 - 0.03 * smooth(SEAM_Z - 0.03, SEAM_Z - 0.01, p[2]) && root(p) > 0.0015, 0.0055, 3)) { const inn = (q) => q.p[2] < SEAM_Z - 0.02; gold.push(band(extend(L, inn(L[0]) ? 0.0010 : 0, inn(L[L.length - 1]) ? 0.0010 : 0), { hw: 0.0036, h: 0.0016, d: 0.0062, shift: 0.0028, wide: ridge })); }
  // 如意結墜線 + 後中縫
  const seg = (pts, o) => pts.map(([x, y]) => onBack(x, y, o)).filter(Boolean), dens = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]);
  for (const s of [1, -1]) gold.push(band(seg([...dens([s * 0.0205, 1.3160], [-s * 0.0140, 1.2815], 8), ...dens([-s * 0.0140, 1.2815], [0, 1.2675], 3).slice(1)], 0.0036 + (s > 0 ? 0.0007 : 0)), { hw: 0.0014, h: 0.0011, d: 0.0015 }));
  gold.push(band(seg(dens([0, 1.2690], [0, 1.2150], 9), 0.0036), { hw: 0.0019, h: 0.0011, d: 0.0015 }));

  // ───────── 立領 ─────────
  const ray = (th, y, off, cz = -0.016) => { // 由頸軸向外求 bodySDF=off 半徑（割線法）
    const s = Math.sin(th), c = Math.cos(th); let a = 0.02, b = 0.16; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; bodySDF([s * m, y, cz + c * m]) < off ? (a = m) : (b = m); } return [s * b, y, cz + c * b];
  };
  const topY = (() => { // 平滑立領前緣（θ→高度）
    const c = new GX.CatmullRomCurve3([[0, 1.3915], [0.05, 1.3965], [0.14, 1.4070], [0.40, 1.4220], [0.85, 1.4355], [1.5, 1.4415], [2.3, 1.4445], [Math.PI, 1.4460]].map(([a, y]) => new GX.Vector3(a, y * 10, 0)), false, 'centripetal').getPoints(80).map((p) => [p.x, p.y / 10]); const f = lut(c); return (th) => f(Math.abs(th)); })();
  const collarP = (th, v) => { const y1 = topY(th), y0 = Math.min(baseY(th), y1 - 0.002); const A = ray(th, y0, 0.0090 + 0.0014 * smooth(1.9, 0.9, Math.abs(th))), B = ray(th, y1, 0.0058), k = Math.pow(v, 1.35), m = Math.pow(1 - v, 2); return [lerp(B[0], A[0], m), lerp(y0, y1, k), lerp(B[2], A[2], m)]; };
  await rest();
  const NU = 34, NC = 5, collar = kit.shell((u, v) => { const s = u * 2 - 1, th = Math.sign(s) * Math.pow(Math.abs(s), 1.35) * Math.PI; return collarP(th === 0 ? 1e-4 : th, v); }, NU, NC, { thickness: (u, v) => lerp(0.0008, 0.0022, smooth(0, 0.35, v)), closedU: true });
  { const U = collar.attributes.uv, M = (NU + 1) * (NC + 1); for (let i = 0; i < U.count; i++) U.setXY(i, ...SW(i >= M && i < 2 * M ? 4 : 0));
    const N = collar.attributes.normal, P = collar.attributes.position; for (let i = 0; i < M; i++) N.setXYZ(i, ...norm([P.getX(i), 0.012, P.getZ(i) + 0.016])); } // 圓柱化法線：陰影交界乾淨
  rig.add(collar, mCloth, { skin: 'body', name: 'torso_collar', shade: (p) => 1 - 0.22 * smooth(-0.03, 0.02, p[2]) });
  { const L = []; for (let i = 0; i <= 48; i++) { const k = (i / 48) * 2 - 1, th = Math.PI + Math.sign(k) * (1 - Math.pow(1 - Math.abs(k), 1.5)) * (Math.PI - 0.022); L.push({ p: collarP(th > Math.PI ? th - Math.PI * 2 : th, 1), n: norm([Math.sin(th), 0.15, Math.cos(th)]) }); } gold.push(band(extend(L, 0.0062, 0.0062), { hw: 0.0030, h: 0.0022, d: 0.0022 })); } // 兩端延伸到盤扣後方，領口不留縫

  /** 去掉看不到的內面三角形（保留封邊，外描邊仍正確） */
  const dropInner = (g, M) => { const a = g.index.array, o = []; for (let i = 0; i < a.length; i += 3) if (!(a[i] >= M && a[i] < 2 * M && a[i + 1] < 2 * M && a[i + 2] < 2 * M)) o.push(a[i], a[i + 1], a[i + 2]); g.setIndex(o); return g; };

  const outerOnly = (g, M) => { g.setIndex([...g.index.array].filter((_, i, a) => { const k = i - (i % 3); return a[k] < M && a[k + 1] < M && a[k + 2] < M; })); return g; }; // 邊緣有滾邊蓋住時只留外面

  // ───────── 腰封 ─────────
  const Wz = 0.014; // 腰部中軸
  const wrapPt = (th, y, off) => ray(th, y, off, Wz);
  const thX = (x, w = 0.107, h = 0.080) => (Math.abs(x) >= w ? Math.sign(x) * Math.PI / 2 : Math.atan2(x, h * Math.sqrt(1 - (x / w) ** 2)));
  const smoothLut = (rows) => lut(new GX.CatmullRomCurve3(rows.map(([a, y]) => new GX.Vector3(a, y * 10, 0)), false, 'centripetal').getPoints(120).map((p) => [p.x, p.y / 10]));
  const H = Math.PI / 2, tip = thX(-0.0285);
  const top = smoothLut([[tip, 1.128], [thX(-0.0272), 1.1385], [thX(-0.0230), 1.1510], [thX(-0.0145), 1.1625], [thX(-0.002), 1.1725], [thX(0.018), 1.1835], [thX(0.04), 1.1910], [thX(0.07), 1.1965], [H, 1.2000], [Math.PI - thX(0.08), 1.1965], [Math.PI - thX(0.05), 1.1885], [Math.PI - thX(0.022), 1.1715], [Math.PI, 1.1500]]);
  const bot = smoothLut([[tip, 1.124], [thX(-0.0272), 1.1135], [thX(-0.0230), 1.1020], [thX(-0.0145), 1.0915], [thX(-0.002), 1.0815], [thX(0.015), 1.0705], [thX(0.035), 1.0635], [thX(0.055), 1.0630], [thX(0.085), 1.0700], [H, 1.0790], [Math.PI - thX(0.07), 1.0790], [Math.PI, 1.0770]]);
  const beltTex = drawBelt(ctx), mBelt = toon({ name: 'torso_belt', kind: 'silk', map: beltTex.map, mask: beltTex.mask, shade: '#b9bad6', shade2: '#9fa0c4', spec: '#1c1c2c', rim: 0.35, thr2: -0.05, soft: 0.035 });
  const beltGeo = [], cord = [], BS = (i) => [(8 + i * 16) / 2048, 1 - 8 / 512];
  await rest();
  for (const s of [1, -1]) {
    const NU2 = 32, NV2 = 4, end = s > 0 ? tip : thX(-0.022), thU = (u) => lerp(end, Math.PI, Math.pow(u, 1.55));
    const offV = (th, v) => { const dip = 0.0014 * smooth(0.6, 1, v) * smooth(0.5, 1.2, th) * smooth(2.5, 2.0, th); return 0.0088 + (s > 0 ? 0.0019 * smooth(0.95, 0.45, th) : 0) + 0.0018 * smooth(2.0, 2.5, th) - dip + 0.0074 * smooth(1.116, 1.074, lerp(bot(th), top(th), v)) * (0.45 * smooth(0.5, 0.2, Math.abs(th)) + smooth(0.75, 1.05, th)) /* 下緣外張，蓋住裙頭 */ - (s < 0 ? 0.0028 * smooth(0.03, -0.12, th) : 0); };
    const pt = (th, v, k = 0) => { const y = lerp(bot(th), top(th), v), p = wrapPt(th, y, offV(th, v) - 0.0015 + k); return [p[0] * s, p[1], p[2]]; };
    const g = kit.shell((u, v) => pt(thU(u), v), NU2, NV2, { thickness: 0.003, flip: s < 0 }), U = g.attributes.uv, M = (NU2 + 1) * (NV2 + 1);
    for (let i = 0; i < U.count; i++) i >= M && i < 2 * M ? U.setXY(i, ...BS(1)) : U.setXY(i, lerp(0.02, 0.98, U.getX(i) * 2), U.getY(i) * 0.94);
    beltGeo.push(outerOnly(g, M));
    // 滾邊：上緣→下緣一圈
    const edge = []; const n = 34, nn = (th) => norm([Math.sin(th) * s, 0, Math.cos(th) * 1.25]); for (let i = 0; i <= n; i++) { const th = thU(1 - i / n); edge.push({ p: pt(th, 1, 0.0012), n: nn(th) }); } for (let i = 1; i <= n; i++) { const th = thU(i / n); edge.push({ p: pt(th, 0, 0.0012), n: nn(th) }); }
    if (s < 0) edge.reverse(); cord.push(band(edge, { hw: 0.0017, h: 0.0013, d: 0.0030, uv: BS(1) }));
  }
  // 前方青色襯布（V 口內）
  const arc = (x) => 1.2035 - 0.012 * Math.pow(Math.abs(x) / 0.044, 2.2);
  const lin = kit.shell((u, v) => { const x = (u * 2 - 1) * 0.052, y = lerp(1.150, arc(x), v); return wrapPt(thX(x), y, 0.0050); }, 12, 3, { thickness: 0.0012 });
  { const U = lin.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, ...SW(3)); }
  rig.add(dropInner(lin, 13 * 4), mCloth, { skin: 'body', name: 'torso_lining', shade: (p) => 1 - 0.2 * smooth(1.185, 1.172, p[1]) });
  // 背面雲頭片
  const cloud = lut([...spline([[0, 1.2270], [0.006, 1.2200], [0.0175, 1.2145]], 8), ...spline([[0.0175, 1.2145], [0.024, 1.2155], [0.036, 1.2115], [0.045, 1.2040]], 10).slice(1), ...spline([[0.045, 1.2040], [0.054, 1.1990], [0.061, 1.1880], [0.063, 1.170]], 8).slice(1)]);
  const CW = 0.0625, cloudG = kit.shell((u, v) => { const x = -(u * 2 - 1) * CW; return wrapPt(Math.PI - thX(x) , lerp(1.128, cloud(Math.abs(x)), v), 0.0048); }, 40, 4, { thickness: 0.0020 });
  // 背面垂尖片
  const pen = (x) => 1.0215 + 0.028 * Math.pow(Math.abs(x) / 0.030, 0.95), penP = (x, y) => wrapPt(Math.PI - thX(x), y, 0.0070 + 0.0095 * smooth(1.085, 1.045, y));
  const penG = kit.shell((u, v) => { const x = -(u * 2 - 1) * 0.030; return penP(x, lerp(pen(x), 1.100, v)); }, 10, 6, { thickness: 0.0028 });
  const flatUV = (g, i) => { const U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, ...BS(i)); return g; };
  beltGeo.push(flatUV(outerOnly(cloudG, 41 * 5), 0), flatUV(penG, 0));
  await rest();
  rig.add(kit.merge([...beltGeo, ...cord]), mBelt, { skin: 'body', name: 'torso_belt' });
  const line = (pts, f, o) => band(pts.map(([x, y]) => { const p = f(x, y); return { p, n: norm([p[0] * 1.2, 0, p[2] - Wz]) }; }), o);
  const cx = []; for (let i = -28; i <= 28; i++) { const x = (i / 28) * 0.0600; if (i && Math.abs(i) < 2) continue; cx.push([x, cloud(Math.abs(x))]); } cx.unshift([-0.0615, 1.176]); cx.push([0.0615, 1.176]);
  const onCloud = (x, y) => wrapPt(Math.PI - thX(x), y, 0.0060), onPen = (x, y) => add(penP(x, y), [0, 0, -0.0014]);
  gold.push(line(cx, onCloud, { hw: 0.0032, h: 0.0013, d: 0.003, shift: 0.0022 }));
  const px = []; for (let i = -10; i <= 10; i++) { const x = (i / 10) * 0.0290; px.push([x, pen(x)]); }
  gold.push(line([[-0.0290, 1.082], [-0.0290, 1.066], ...px, [0.0290, 1.066], [0.0290, 1.082]], onPen, { hw: 0.0030, h: 0.0013, d: 0.003, shift: -0.0022 }));
  // 小菱形與翼紋（金線）
  const dia = (cy, a, b, f) => { const L = [[0, cy + b], [a, cy], [0, cy - b], [-a, cy]].map(([x, y]) => { const p = f(x, y); return { p, n: norm([p[0], 0, p[2] - Wz]) }; }); L.closed = true; return band(L, { hw: 0.0009, h: 0.0008, d: 0.001 }); };
  gold.push(dia(1.1880, 0.0045, 0.0105, onCloud));
  for (const s of [1, -1]) { const w = spline([[s * 0.0100, 1.1890], [s * 0.0100, 1.1950], [s * 0.0135, 1.2005], [s * 0.0180, 1.1995], [s * 0.0205, 1.1965], [s * 0.0260, 1.1985], [s * 0.0310, 1.1960], [s * 0.0345, 1.1910]], 22); gold.push(line(w, onCloud, { hw: 0.0009, h: 0.0008, d: 0.001, taper: 3 })); const q = spline([[0, 1.0385], [s * 0.006, 1.0440], [s * 0.0125, 1.0535]], 6); gold.push(line(q, onPen, { hw: 0.0009, h: 0.0008, d: 0.001, taper: 2 })); }
  gold.push(line(dens([0, 1.0385], [0, 1.0600], 4), onPen, { hw: 0.0009, h: 0.0008, d: 0.001, taper: 2 }));

  rig.add(kit.merge(teal), mCloth, { skin: wCloth, name: 'torso_trim' });
  rig.add(kit.merge(gold), mGold, { skin: wCloth, name: 'torso_gold' });
  return {};
}

// ───────── 上衣貼圖：左半正視、右半背視。mask R=金線 G=AO（畫卡通陰影形狀）─────────
function drawCloth({ canvasTex, PAL }, { PX, C, mm, wrapL, underL, capeEdge, yokeL }) {
  const paint = (mask) => (x) => {
    const W = PX * 2; x.lineJoin = x.lineCap = 'round';
    x.fillStyle = mask ? '#00ff00' : PAL.white; x.fillRect(0, 0, W, PX);
    let ox = 0; const at = (p) => { const q = C(...p); return [q[0] + ox, q[1]]; };
    const path = (pts, close) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...at(p)) : x.moveTo(...at(p)))); if (close) x.closePath(); };
    const gold = (r) => `rgb(${Math.round(r * 255)},255,0)`;
    const line = (pts, w, c, r) => { path(pts); x.strokeStyle = mask ? gold(r) : c; x.lineWidth = w * mm; x.stroke(); };
    const fill = (pts, c, r) => { path(pts, true); x.fillStyle = mask ? gold(r) : c; x.fill(); };
    /** 兩端收尖的筆觸（pts 中線，w 公釐） */
    const brush = (pts, w, c, r) => { const L = [], R = [], n = pts.length; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (Math.sin(Math.PI * Math.min(1, (i / (n - 1)) * 0.92 + 0.08)) ** 0.7 * w) / 2000, nx = (-(b[1] - a[1]) / l) * k, ny = ((b[0] - a[0]) / l) * k; L.push([p[0] + nx, p[1] + ny]); R.push([p[0] - nx, p[1] - ny]); }); fill([...L, ...R.reverse()], c, r); };
    const curl = (cx, cy, r, a0, dir, turns = 1.35) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, a = a0 + dir * t * turns * Math.PI * 2, q = r * (1 - 0.86 * t); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; });
    const bez = (a, b, c, d, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
    /** 雙鉤雲紋：先粗後細疊出描邊帶 */
    const dbl = (paths, a, b, edge, core, r1, r0) => { for (const [w, c, r] of [[a, edge, r1], [b, core, r0]]) for (const p of paths) line(p, w, c, r); };
    const THR = PAL.thread, PALE = '#f6ead0', LN = '#d3b98a';

    // 公主線（細暗縫）
    if (!mask) for (const s of [1, -1]) { path(bez([s * 0.080, 1.285], [s * 0.084, 1.258], [s * 0.076, 1.228], [s * 0.0655, 1.195])); x.strokeStyle = 'rgba(120,118,150,.55)'; x.lineWidth = 0.55 * mm; x.stroke(); }

    x.save(); path([...yokeL, [0.16, 1.1], [-0.16, 1.1], ...yokeL.slice(1).reverse().map(([a, b]) => [-a, b])], true); x.clip(); // 只繡在短披以下
    // ── 交領祥雲刺繡：沿襟邊的波浪雲帶 + 雲頭 ──
    const along = (poly) => { const d = [0]; for (let i = 1; i < poly.length; i++) d.push(d[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1])); return (s, o, sg) => { let i = 0; while (i < d.length - 2 && d[i + 1] < s) i++; const a = poly[i], b = poly[i + 1], t = (s - d[i]) / (d[i + 1] - d[i]), l = d[i + 1] - d[i]; return [a[0] + (b[0] - a[0]) * t - (sg * (b[1] - a[1]) / l) * o, a[1] + (b[1] - a[1]) * t + (sg * (b[0] - a[0]) / l) * o]; }; };
    for (const [poly, sg, s0, s1, tail] of [[wrapL, 1, 0.050, 0.206, 1], [underL, -1, 0.050, 0.158, 0]]) {
      const A = along(poly), N = 90, up = [], dn = [];
      const rib = (q) => { const t = Math.min(1, Math.max(0, (q - s0) / (s1 - s0))); return 0.0165 + 0.0036 * Math.sin(t * Math.PI * (tail ? 5.2 : 4.2) + 0.6) + (tail ? 0.0070 * t * t : 0); };
      // 雲頭：成對小渦卷
      const heads = tail ? [[0.078, 0.0250, 0.0050, 1], [0.106, 0.0255, 0.0062, -1], [0.150, 0.0290, 0.0068, 1], [0.190, 0.0310, 0.0056, -1]] : [[0.078, 0.0250, 0.0050, 1], [0.106, 0.0255, 0.0060, -1], [0.134, 0.0240, 0.0052, 1]];
      const P = [...heads, ...(tail ? [[0.2235, 0.0215, 0.0062, 1]] : [])].map(([s, o, r, d]) => [...bez([s - d * (r + 0.011), rib(s - d * (r + 0.011))], [s - d * (r + 0.004), rib(s - d * (r + 0.004)) + 0.001], [s - d * 0.005, o - r], [s, o - r], 14), ...curl(s, o, r, -Math.PI / 2, d, 1.3).slice(1)].map(([u, v]) => A(u, v, sg)));
      dbl(P, 1.9, 0.8, LN, PALE, 0.42, 0.08);
      for (let i = 0; i <= N; i++) { const t = i / N, s = s0 + (s1 - s0) * t, o = rib(s), k = Math.min(1, t * 7, (1 - t) * 4 + 0.15), w = (0.0033 + 0.0011 * Math.sin(t * Math.PI * 9)) * k; up.push(A(s, o - w, sg)); dn.push(A(s, o + w, sg)); }
      fill([...up, ...dn.slice().reverse()], PALE, 0.08); line(up, 0.62, LN, 0.42); line(dn, 0.62, LN, 0.42);
      line(up.map((p, i) => [(p[0] * 0.55 + dn[i][0] * 0.45), (p[1] * 0.55 + dn[i][1] * 0.45)]).slice(6, -8), 0.35, THR, 0.35);
    }
    x.restore();
    // 肩頭淡雲紋
    for (const s of [1, -1]) { line(curl(s * 0.099, 1.3630, 0.0068, s > 0 ? 3.4 : -0.3, -s), 0.55, '#dccfae', 0.35); line(curl(s * 0.0905, 1.3535, 0.0046, s > 0 ? 3.2 : 0, -s), 0.5, '#dccfae', 0.35); brush(bez([s * 0.1055, 1.3600], [s * 0.106, 1.346], [s * 0.100, 1.336], [s * 0.0965, 1.326]), 1.2, '#dccfae', 0.3); brush(bez([s * 0.0945, 1.3510], [s * 0.095, 1.343], [s * 0.091, 1.336], [s * 0.088, 1.330]), 1.0, '#dccfae', 0.3); }

    // ── 背面 ──
    ox = PX; const M = (pts, s) => pts.map(([a, b]) => [a * s, b]);
    for (const s of [1, -1]) { if (!mask) { path(M(bez([0.083, 1.33], [0.086, 1.29], [0.078, 1.24], [0.066, 1.19]), s)); x.strokeStyle = 'rgba(120,118,150,.45)'; x.lineWidth = 0.55 * mm; x.stroke(); } }
    // 披肩領：米金底 + 內緣細線 + 卷雲
    x.save(); path([...capeEdge, [-0.15, 1.45], [0.15, 1.45]], true); x.clip();
    if (!mask) { const g = x.createLinearGradient(0, C(0, 1.40)[1], 0, C(0, 1.315)[1]); g.addColorStop(0, PAL.white); g.addColorStop(0.35, '#fbf5e8'); g.addColorStop(1, '#f7ebd0'); x.fillStyle = g; x.fillRect(PX, 0, PX, PX); }
    path(capeEdge); x.strokeStyle = mask ? gold(0.7) : LN; x.lineWidth = 19.5 * mm; x.stroke(); path(capeEdge); x.strokeStyle = mask ? gold(0) : '#faf1dd'; x.lineWidth = 18.3 * mm; x.stroke();
    for (const s of [1, -1]) {
      const K = [[[0.1080, 1.3700], [0.092, 1.3560], [0.0660, 1.3545], [0.0625, 1.3740], 0.0735, 1.3745, 0.0110], [[0.0625, 1.3300], [0.050, 1.3190], [0.0330, 1.3300], [0.0355, 1.3510], 0.0447, 1.3515, 0.0092], [[0.1205, 1.3790], [0.112, 1.3710], [0.0965, 1.3700], [0.0960, 1.3790], 0.1020, 1.3795, 0.0060]].map(([a, b, c, d, cx, cy, r]) => M([...bez(a, b, c, [cx - r, cy], 20), ...curl(cx, cy, r, Math.PI, -1, 1.45).slice(1)], s));
      dbl(K, 3.0, 1.7, '#cfae74', '#f8ecd0', 0.6, 0);
      // 雲尾流線
      const F = (a, b, c, d, w) => brush(M(bez(a, b, c, d), s), w, '#d3b57e', 0.66);
      F([0.0800, 1.3585], [0.088, 1.3575], [0.099, 1.3640], [0.1090, 1.3735], 1.5); F([0.0860, 1.3680], [0.090, 1.3650], [0.096, 1.3660], [0.1010, 1.3700], 1.2);
      F([0.0445, 1.3370], [0.047, 1.3300], [0.054, 1.3300], [0.0610, 1.3365], 1.5); F([0.0480, 1.3425], [0.051, 1.3385], [0.056, 1.3385], [0.0605, 1.3430], 1.1); F([0.0330, 1.3420], [0.026, 1.3350], [0.026, 1.3260], [0.0360, 1.3225], 1.5);
      F([0.0560, 1.3560], [0.060, 1.3530], [0.064, 1.3560], [0.0640, 1.3620], 1.2);
      F([0.0330, 1.3580], [0.031, 1.3700], [0.042, 1.3800], [0.0570, 1.3860], 1.5); F([0.0250, 1.3640], [0.025, 1.3760], [0.033, 1.3850], [0.0440, 1.3910], 1.1);
    }
    x.restore(); ox = 0;
    // 色票：0 白 1 深青 2 淺青 3 青 4 冰藍
    [PAL.white, PAL.teal, PAL.tealLight, PAL.teal, PAL.ice].forEach((c, i) => { x.fillStyle = mask ? '#00ff00' : c; x.fillRect(PX + i * 16, 0, 16, 16); });
  };
  return { map: canvasTex(PX * 2, PX, paint(false)), mask: canvasTex(PX * 2, PX, paint(true), { srgb: false }) };
}

// ───────── 腰封貼圖（u 由前端繞到後中、v 下緣→上緣）─────────
function drawBelt({ canvasTex, PAL, kit }) {
  const W = 2048, H = 512;
  const paint = (mask) => (x) => {
    x.lineJoin = x.lineCap = 'round'; x.fillStyle = mask ? '#00ff00' : PAL.navy; x.fillRect(0, 0, W, H);
    if (!mask) { const g = x.createLinearGradient(0, H * 0.06, 0, H); g.addColorStop(0, 'rgba(44,45,76,.55)'); g.addColorStop(0.16, 'rgba(44,45,76,0)'); g.addColorStop(0.84, 'rgba(44,45,76,0)'); g.addColorStop(1, 'rgba(44,45,76,.6)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const Y = (v) => H - v * 0.94 * H, R = kit.rng(7);
    // 暗紋：牡丹與卷葉
    const tone = (a) => (mask ? 'rgba(0,255,0,0)' : `rgba(124,125,168,${a})`);
    /** 牡丹：由外而內多層圓瓣，瓣緣帶缺口 */
    const peony = (cx, cy, s, rot) => { x.save(); x.translate(cx, cy); x.scale(1.32 * s, s); x.rotate(rot); x.lineWidth = 2.4 / s;
      for (const [n, r, a, o] of [[7, 62, 0.34, 0], [6, 46, 0.42, 0.45], [5, 31, 0.50, 0.2], [3, 17, 0.60, 0.6]]) for (let i = 0; i < n; i++) { x.save(); x.rotate((i / n) * 6.2832 + o); const w = r * Math.sin(Math.PI / n) * 1.25; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-w * 0.9, -r * 0.25, -w * 1.25, -r * 0.85, -w * 0.55, -r * 0.98); x.quadraticCurveTo(-w * 0.2, -r * 1.04, 0, -r * 0.9); x.quadraticCurveTo(w * 0.2, -r * 1.04, w * 0.55, -r * 0.98); x.bezierCurveTo(w * 1.25, -r * 0.85, w * 0.9, -r * 0.25, 0, 0); if (!mask) { x.fillStyle = PAL.navy; x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1; } x.fillStyle = tone(a * 0.30); x.strokeStyle = tone(a); x.fill(); x.stroke(); x.restore(); } x.restore(); };
    const leaf = (cx, cy, l, a) => { x.save(); x.translate(cx, cy); x.scale(1.32, 1); x.rotate(a); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.2, -l * 0.38, l * 0.7, -l * 0.34, l, 0); x.bezierCurveTo(l * 0.7, l * 0.20, l * 0.3, l * 0.26, 0, 0); x.fillStyle = tone(0.12); x.strokeStyle = tone(0.30); x.lineWidth = 2.2; x.fill(); x.stroke(); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -l * 0.10, l * 0.9, 0); x.stroke(); x.restore(); };
    const tendril = (cx, cy, r, a0, d) => { x.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = a0 + d * t * 8.2, q = r * (1 - 0.85 * t); x.lineTo(cx + Math.cos(a) * q * 1.32, cy + Math.sin(a) * q); } x.strokeStyle = tone(0.32); x.lineWidth = 2.6; x.stroke(); };
    for (let i = 0; i < 6; i++) { const cx = 330 + i * 330, t = i % 2, cy = Y(t ? 0.30 : 0.70), c2 = cx + 165, y2 = Y(t ? 0.74 : 0.27), f = t ? -1 : 1; for (const [a, l] of [[0.5, 92], [1.5, 80], [2.7, 92], [3.7, 84], [5.6, 88]]) leaf(cx, cy, l + R() * 8, a + i * 0.4); peony(cx, cy, 1, i * 0.7); tendril(c2, y2, 34, 1.57 * f, f); tendril(c2 + 62, y2 + f * 26, 22, -1.57 * f, -f); tendril(c2 - 66, y2 + f * 22, 20, 2.4 * f, f); leaf(c2 + 20, y2 - 40 * f, 44, -0.5 * f); }
    // 內緣金線
    for (const v of [0.915, 0.085]) { x.strokeStyle = mask ? 'rgb(150,255,0)' : '#cbb48c'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, Y(v)); x.lineTo(W, Y(v)); x.stroke(); }
    [PAL.navy, PAL.navyDeep].forEach((c, i) => { x.fillStyle = mask ? '#00ff00' : c; x.fillRect(i * 16, 0, 16, 16); });
  };
  return { map: canvasTex(W, H, paint(false)), mask: canvasTex(W, H, paint(true), { srgb: false }) };
}
