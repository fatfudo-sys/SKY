// 裙與腰帶：藏青短裙、青色襯片、前片、外裙長擺(前高後低)、後中蓮花雙擺、垂紗、腰帶、蝴蝶結、飄帶。
// 作法：每一層布先定義「布面座標」(θ,y) 或 (x,y) → 3D 的連續曲面，布片/金邊/貼圖/蒙皮都用同一座標，層與層才不會互穿。
const RAD = Math.PI / 180;

export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, anat, kit, motif, PAL, toon, canvasTex, chainW, mixW } = ctx;
  const { lerp, clamp, smooth } = kit, V3 = GX.Vector3;
  const v3 = (a) => new V3(a[0], a[1], a[2]);

  /** 平滑查表：rows=[[key,a,b..],...] key 遞增 → key => [a,b..] */
  const table = (rows) => (k) => {
    const n = rows.length; if (k <= rows[0][0]) return rows[0].slice(1); if (k >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (rows[i + 1][0] < k) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)], h = c[0] - b[0], t = (k - b[0]) / h, t2 = t * t, t3 = t2 * t, out = [];
    for (let j = 1; j < b.length; j++) { const m0 = (c[j] - a[j]) / (c[0] - a[0]) * h, m1 = (d[j] - b[j]) / (d[0] - b[0]) * h; out.push((2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m1); }
    return out;
  };
  const tab1 = (rows) => { const f = table(rows); return (k) => f(k)[0]; };

  // ───────────────────────── 1. 外裙基準曲面（+X 側；-X 側鏡射）─────────────────────────
  // 每個高度一圈超橢圓：[y, 半寬 w, 中心 zc, 前半徑 bf, 後半徑 bb]
  const CONE = table([
    [0.24, 0.309, -0.168, 0.040, 0.104], [0.40, 0.281, -0.156, 0.050, 0.106], [0.52, 0.2565, -0.140, 0.065, 0.097], [0.607, 0.238, -0.119, 0.078, 0.090], [0.673, 0.223, -0.097, 0.088, 0.092],
    [0.753, 0.205, -0.066, 0.104, 0.103], [0.863, 0.182, -0.030, 0.110, 0.110], [0.953, 0.1595, -0.005, 0.102, 0.102], [1.02, 0.135, 0.007, 0.088, 0.086], [1.06, 0.114, 0.0125, 0.080, 0.075], [1.10, 0.1000, 0.0150, 0.0745, 0.068], [1.13, 0.0975, 0.015, 0.073, 0.067],
  ]);
  const expo = (y) => lerp(1.38, 2.25, smooth(0.30, 0.80, y)); // 超橢圓指數：上段略方(容納大腿)，下擺較平直(披風狀)
  /** 二分求根 */
  const bis = (f, a, b) => { let fa = f(a); for (let i = 0; i < 18; i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; };
  /** 外裙曲面點；off = 往外偏移（疊層用） */
  const cone = (th, y, off = 0, folds = 1) => {
    const [w, zc, bf, bb] = CONE(y), s = Math.sin(th * RAD), c = Math.cos(th * RAD), b = c > 0 ? bf : bb;
    const e = expo(y), r = Math.pow(Math.pow(Math.abs(s), e) + Math.pow(Math.abs(c), e), -1 / e); let nx = s / w, nz = c / b; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const d = off + (folds ? fold(th, y) : 0); return [w * r * s + nx * d, y, zc + b * r * c + nz * d];
  };
  // 各邊界的角度（θ=0 正前，90 體側，180 正後）
  const thA = tab1([[0.26, 94], [0.50, 93], [0.655, 90.5], [0.70, 94], [0.753, 100], [0.86, 104.5], [0.95, 107], [1.0, 105], [1.077, 101], [1.12, 100]]);
  const xTab = (rows, a = 92, b = 180) => tab1(rows.map(([y, x]) => [y, bis((t) => cone(t, y, 0, 0)[0] - x, a, b)])); // 以背視圖量到的 X 反求 θ
  const thInner = xTab([[0.33, 0.151], [0.45, 0.139], [0.60, 0.112], [0.80, 0.075], [1.10, 0.036]]);
  const thB = xTab([[0.40, 0.200], [0.50, 0.189], [0.72, 0.152], [0.853, 0.127], [0.97, 0.105], [1.07, 0.087], [1.12, 0.077]]);
  const slitX = tab1([[0.39, 0.0625], [0.55, 0.0445], [0.716, 0.0270], [0.853, 0.0125], [0.885, 0.0055], [0.907, 0]]), slitTab = xTab(Array.from({ length: 15 }, (_, i) => { const y = lerp(0.39, 0.907, i / 14); return [y, Math.max(0, slitX(y))]; })), thSlit = (y) => (y >= 0.907 ? 180 : Math.min(180, slitTab(y)));
  const thLead = tab1([[0.26, 94], [0.50, 93], [0.655, 90.5], [0.695, 84], ...[[0.725, 0.2035], [0.753, 0.1895], [0.78, 0.175], [0.82, 0.1545], [0.87, 0.1355], [0.92, 0.1180], [0.96, 0.1040], [1.02, 0.0825], [1.06, 0.0710], [1.12, 0.0660]].map(([y, x]) => [y, bis((t) => cone(t, y, 0, 0)[0] - x, 15, 89)])]);
  const qOf = (th, y) => { const l = thLead(y); return (th - l) / (180 - l); }, thOf = (q, y) => lerp(thLead(y), 180, q);
  // 摺浪振幅：腰部幾乎平整，往下擺漸增
  const foldA = tab1([[0.26, 0.0135], [0.45, 0.0115], [0.65, 0.0078], [0.85, 0.0045], [1.0, 0.0018], [1.07, 0.0]]);
  const fold = (th, y) => { const q = qOf(th, y), r = 1 - q, p = r * (2.55 + 0.25 * (1 - y)); return foldA(y) * (0.78 * Math.cos(6.2832 * p) + 0.26 * Math.cos(6.2832 * p * 2.1) - 0.15) * smooth(-0.02, 0.16, q); };
  // 由 (|x|,y) 找後側 θ；由 (z,y) 找體側 θ
  const thBack = (x, y) => (x <= 1e-5 ? 180 : x >= cone(92, y, 0, 0)[0] ? 91 : bis((t) => cone(t, y, 0, 0)[0] - x, 92, 180)), thSide = (z, y) => bis((t) => cone(t, y, 0, 0)[2] - z, 25, 179);

  /** 腰封以下才放開：越往上越貼身（cap=在腰封底下離身體的最大距離），各層疊進腰封內不外露 */
  const tuck = (p, cap) => { const k = smooth(1.036, 1.068, p[1]); if (k <= 0) return p; const lim = lerp(0.028, cap, k); if (anat.bodySDF(p) <= lim) return p; const q = anat.project([p[0], p[1], p[2]], lim, anat.bodySDF, 5).p; return [q[0], p[1], q[2]]; };

  // ───────────────────────── 2. 飄動骨鏈 ─────────────────────────
  const LV = [1.05, 0.92, 0.77, 0.61, 0.44, 0.28], CQ = [0, 0.26, 0.5, 0.74, 0.95];
  const levelT = (L, y) => { if (y >= L[0]) return 0; for (let i = 1; i < L.length; i++) if (y >= L[i]) return (i - 1 + (L[i - 1] - y) / (L[i - 1] - L[i])) / (L.length - 1); return 1; };
  const outer = { L: [], R: [] };
  for (const S of ['L', 'R']) CQ.forEach((q, i) => { const s = S === 'L' ? 1 : -1; outer[S][i] = rig.chain(`${S}_skirt_outer${i}`, 'hips', LV.map((y) => { const p = cone(thOf(q, y), y); return [p[0] * s, p[1], p[2]]; }), { lattice: 'skirt_outer', order: S === 'L' ? i : 2 * CQ.length - 1 - i, stiffness: 0.20, damping: 0.16, gravity: 0.7, radius: 0.006, wind: 0.8 }); });
  const FX = [-0.045, 0.028, 0.092], FL = [1.045, 0.955, 0.865, 0.78, 0.705];

  // 前片曲面（世界 x,y → z）
  const FZ = table([[0.69, 0.1385, 0.046], [0.80, 0.1305, 0.043], [0.90, 0.1215, 0.040], [0.95, 0.1155, 0.042], [1.0, 0.1080, 0.045], [1.06, 0.0975, 0.043], [1.10, 0.0900, 0.040]]);
  const frontPt = (x, y, off = 0) => {
    const [z, d] = FZ(y), k = smooth(1.03, 0.72, y), f = k * 0.0034 * Math.sin((x - 0.004) * 66 + (0.7 - y) * 3);
    return [x, y, z - d * Math.pow(Math.abs(x) / 0.1, 2.2) + f + off];
  };
  const front = FX.map((x, i) => rig.chain(`skirt_front${i}`, 'hips', FL.map((y) => frontPt(x, y)), { lattice: 'skirt_front', order: i, stiffness: 0.22, damping: 0.16, gravity: 0.8, radius: 0.018, wind: 0.7 }));

  /** 只留最大 4 個影響並正規化（rig.add 截斷 4 骨時不會重新正規化，必須在這裡處理） */
  const top4 = (W) => { if (W.length <= 4) return W; const a = W.slice().sort((x, y) => y[1] - x[1]).slice(0, 4), t = a.reduce((q, e) => q + e[1], 0); return a.map(([b, w]) => [b, w / t]); };
  const blend = (o, W, k) => { for (const [b, w] of W) o[b] = (o[b] || 0) + w * k; };
  /** 外裙蒙皮：(θ,y) → 相鄰兩鏈；開衩以上左右半邊共用權重 */
  const wOuter = (th, y, p) => {
    const t = levelT(LV, y), q = clamp(qOf(th, y)); let i = 0; while (i < CQ.length - 2 && CQ[i + 1] < q) i++;
    const f = clamp((q - CQ[i]) / (CQ[i + 1] - CQ[i])), o = {}, c = 0.5 * smooth(0.93, 1, q) * smooth(0.80, 0.93, y);
    blend(o, chainW(outer.L[i], t), (1 - f) * (1 - c)); blend(o, chainW(outer.L[i + 1], t), f * (1 - c)); if (c > 0) blend(o, chainW(outer.R[4], t), c);
    const k = smooth(1.085, 1.015, y); return k < 1 ? mixW(anat.bodyWeights(p), Object.entries(o), k) : Object.entries(o);
  };
  const wFront = (x, y, p) => {
    const t = levelT(FL, y), i = x < FX[1] ? 0 : 1, f = clamp((x - FX[i]) / (FX[i + 1] - FX[i])), o = {}; blend(o, chainW(front[i], t), 1 - f); blend(o, chainW(front[i + 1], t), f);
    const k = smooth(1.085, 1.02, y); return k < 1 ? mixW(anat.bodyWeights(p), Object.entries(o), k) : Object.entries(o);
  };

  // ───────────────────────── 3. 布片 / 滾邊 產生器 ─────────────────────────
  /** 布片：C(u,v)→布面座標 [a,b]，P(a,b)→3D，UV(a,b,back,u,v)→貼圖。back=內面從第幾列開始(false=省略看不到的內面)，rims=要封口的邊(t b l r)。
   *  蒙皮以「格點」計算一次、正反面與滾邊共用，金邊因此與布面完全同步變形，不會忽隱忽現 */
  const sheet = (C, P, nu, nv, { thickness = 0.0022, flip = true, UV, closedU = false, back = 0, rims = closedU ? 'tb' : 'tblr' } = {}) => {
    const W = nu + 1, M = W * (nv + 1), G = new Array(M), Q = new Array(M); for (let k = 0; k < M; k++) { const c = Q[k] = C((k % W) / nu, Math.floor(k / W) / nv); G[k] = P(...c); }
    const N = new Array(M), at = (i, j) => G[clamp(j, 0, nv) * W + (closedU ? (i + nu) % nu : clamp(i, 0, nu))], sg = flip ? -1 : 1, h = thickness / 2;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2], X = c[0] - d[0], Y = c[1] - d[1], Z = c[2] - d[2]; let p = y * Z - z * Y, q = z * X - x * Z, r = x * Y - y * X, l = Math.hypot(p, q, r); if (l < 1e-9) { p = 0; q = 0; r = l = 1; } l = sg / l; N[j * W + i] = [p * l, q * l, r * l]; }
    const pos = [], nor = [], uv = [], idx = [], nid = [], bk = [];
    const put = (k, b, n) => { const g = G[k], m = N[k], s = b ? -h : h, c = Q[k], t = UV(c[0], c[1], b, (k % W) / nu, Math.floor(k / W) / nv); pos.push(g[0] + m[0] * s, g[1] + m[1] * s, g[2] + m[2] * s); nor.push(n[0], n[1], n[2]); uv.push(t[0], t[1]); nid.push(k); bk.push(b); return nid.length - 1; };
    const face = (j0, b) => { const o = nid.length; for (let k = j0 * W; k < M; k++) put(k, b, b ? N[k].map((e) => -e) : N[k]); for (let j = 0; j < nv - j0; j++) for (let i = 0; i < nu; i++) { const a = o + j * W + i, c = a + W; (flip ? !b : b) ? idx.push(a, c, a + 1, a + 1, c, c + 1) : idx.push(a, a + 1, c, a + 1, c + 1, c); } };
    face(0, 0); if (back !== false) face(back, 1);
    const rim = (list, inv) => { for (let q = 0; q < list.length - 1; q++) { const a = list[q], b = list[q + 1], A = G[a], B = G[b], m = N[a], x = B[0] - A[0], y = B[1] - A[1], z = B[2] - A[2]; let e = [y * m[2] - z * m[1], z * m[0] - x * m[2], x * m[1] - y * m[0]]; const l = (inv ? -1 : 1) / (Math.hypot(...e) || 1); e = e.map((t) => t * l); const o = put(a, 0, e); put(b, 0, e); const u = nid.length; put(a, 1, e); put(b, 1, e); for (const w of [0, 1]) { uv[(u + w) * 2] = uv[(o + w) * 2]; uv[(u + w) * 2 + 1] = uv[(o + w) * 2 + 1]; bk[u + w] = 0; } inv ? idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2) : idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } };
    const row = (j) => Array.from({ length: W }, (_, i) => j * W + i), colm = (i) => Array.from({ length: nv + 1 }, (_, j) => j * W + i);
    if (rims.includes('t')) rim(row(0), flip); if (rims.includes('b')) rim(row(nv), !flip); if (rims.includes('l')) rim(colm(0), !flip); if (rims.includes('r')) rim(colm(nu), flip);
    const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new GX.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    /** (u,v) 所在三角形的三個格點與重心座標 */
    const loc = (u, v) => { const x = clamp(u) * nu, y = clamp(v) * nv, i = Math.min(nu - 1, x | 0), j = Math.min(nv - 1, y | 0), a = j * W + i, s = x - i, t = y - j; return s + t <= 1 ? [[a, 1 - s - t], [a + 1, s], [a + W, t]] : [[a + W + 1, s + t - 1], [a + W, 1 - s], [a + 1, 1 - t]]; };
    const F = (u, v) => { let x = 0, y = 0, z = 0; for (const [k, w] of loc(u, v)) { const p = G[k]; x += p[0] * w; y += p[1] * w; z += p[2] * w; } return new V3(x, y, z); };
    g.userData = { Q, G, nid, q: nid.map((k) => Q[k]), back: bk, F, loc, w: null }; return g;
  };
  /** 格點權重（每塊布只算一次） */
  const nodeW = (base, W) => { const d = base.userData; if (!d.w) d.w = d.G.map((p, k) => top4(W(d.Q[k][0], d.Q[k][1], p))); return d.w; };
  const densify = (pts, step) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const n = step[i] ?? step; for (let k = 0; k < n; k++) o.push(kit.lerpA(pts[i], pts[i + 1], k / n)); } o.push(pts[pts.length - 1]); return o; };
  /** 立體滾邊：直接取樣布片網格 base（不會與布面互穿）。沿 (u,v) 路徑，寬 w 向布內（into 指示內側方向），轉角自動斜接。edge=true 包住布邊；false = 布面上的飾條 */
  const band = (base, path, w, into, { edge = true, h = 0.0021, half = 0.0011, sgn = -1 } = {}) => {
    const { F, loc } = base.userData, e = 6e-3, W = typeof w === 'function' ? w : () => w, n = path.length, pos = [], tri = [];
    const prof = (x) => (edge ? [[0.0022, -half - 0.0006], [-0.0011, -0.0002], [0.0010, half + h * 0.85], [x * 0.62, half + h], [x, half - 0.0013]] : [[0, half - 0.0013], [0.0014, half + h * 0.9], [x - 0.0014, half + h * 0.9], [x, half - 0.0013]]);
    const P3 = path.map((c) => F(...c)); let s0 = 0;
    for (let i = 0; i < n; i++) {
      const [u, v] = path[i], u0 = clamp(u - e), u1 = clamp(u + e), v0 = clamp(v - e), v1 = clamp(v + e);
      const Pu = F(u1, v).sub(F(u0, v)).divideScalar(u1 - u0), Pv = F(u, v1).sub(F(u, v0)).divideScalar(v1 - v0), N = Pu.clone().cross(Pv).normalize().multiplyScalar(sgn);
      const Ta = P3[Math.max(1, i)].clone().sub(P3[Math.max(1, i) - 1]).normalize(), Tb = P3[Math.min(n - 1, i + 1)].clone().sub(P3[Math.min(n - 1, i + 1) - 1]).normalize();
      const Ia = N.clone().cross(Ta).normalize(), Ib = N.clone().cross(Tb).normalize(), I = Ia.clone().add(Ib).normalize(); if (!s0) { s0 = Math.sign(I.dot(Pu.clone().multiplyScalar(into[0]).addScaledVector(Pv, into[1]))) || 1; }
      I.multiplyScalar(s0); const miter = Math.min(3.2, 1 / Math.max(0.3, Math.abs(I.dot(Ia)))), a = Pu.dot(Pu), b = Pu.dot(Pv), d = Pv.dot(Pv), det = a * d - b * b || 1e-12;
      for (const [x, hh] of prof(W(i / (n - 1)))) {
        const D = I.clone().multiplyScalar(x * miter), r0 = D.dot(Pu), r1 = D.dot(Pv), cu = clamp(u + (r0 * d - r1 * b) / det), cv = clamp(v + (r1 * a - r0 * b) / det);
        const p = x <= 0 ? P3[i].clone().add(D) : F(cu, cv); pos.push(p.addScaledVector(N, hh)); tri.push(loc(cu, cv));
      }
    }
    const m = pos.length / n, mm = edge ? 3 : 1, k = Math.min(n - 2, n >> 1) * m + mm, Nn = pos[k + 1].clone().sub(pos[k]).cross(pos[k + m].clone().sub(pos[k])); // 面向布的正面
    const c = path[Math.min(n - 2, n >> 1)], Qn = F(clamp(c[0] + e), c[1]).sub(F(clamp(c[0] - e), c[1])).cross(F(c[0], clamp(c[1] + e)).sub(F(c[0], clamp(c[1] - e)))).multiplyScalar(sgn), fl = Nn.dot(Qn) < 0;
    const g = new GX.BufferGeometry(), idx = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < m - 1; i++) { const a = j * m + i, d = a + m; fl ? idx.push(a, d, a + 1, a + 1, d, d + 1) : idx.push(a, a + 1, d, a + 1, d + 1, d); }
    g.setAttribute('position', new GX.Float32BufferAttribute(pos.flatMap((p) => [p.x, p.y, p.z]), 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(new Float32Array(pos.length * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
    const A = g.attributes.normal, nn = new V3(); for (let i = 0; i < A.count; i++) { nn.fromBufferAttribute(A, i); nn.y += 0.20; nn.normalize(); A.setXYZ(i, nn.x, nn.y, nn.z); } // 法線微仰，讓金邊反射落在亮階
    g.userData = { base, tri }; return g;
  };
  const tex = (w, h, draw, srgb = true) => canvasTex(w, h, draw, { srgb });
  const gold = toon({ name: 'gold', kind: 'metal', color: PAL.gold });
  /** 頂點 i → 骨骼權重（布片查格點；滾邊依所在三角形內插布片的格點） */
  const skinOf = (g, W) => { const d = g.userData; if (!d.tri) { const w = nodeW(g, W); return (p, i) => w[d.nid[i]]; } const w = nodeW(d.base, W); return (p, i) => { const o = {}; for (const [k, f] of d.tri[i]) if (f > 1e-4) blend(o, w[k], f); return top4(Object.entries(o)); }; };
  /** 加入 +X 側幾何並鏡射到 -X 側 */
  const addPair = (g, mat, W, opts = {}) => { const f = skinOf(g, W); rig.add(g, mat, { ...opts, skin: f }); const m = kit.mirrorX(g); rig.add(m, mat, { ...opts, skin: kit.mirrorSkin(f) }); };
  const addOne = (g, mat, W, opts = {}) => rig.add(g, mat, { ...opts, skin: skinOf(g, W) });

  // ───────────────────────── 4. 布料貼圖（紋樣直接描自設定圖像素座標）─────────────────────────
  const AT = 2048, PPM = 2300;
  // 展開座標：各高度沿外裙截面的弧長（以側縫 A 附近 θ=105 為 0）→ 貼圖不變形
  const NY = 45, NT = 75, arcs = Array.from({ length: NY + 1 }, (_, j) => { const y = lerp(0.24, 1.13, j / NY), a = [0]; let p = cone(30, y, 0, 0); for (let i = 1; i <= NT; i++) { const r = cone(30 + 2 * i, y, 0, 0); a.push(a[i - 1] + Math.hypot(r[0] - p[0], r[2] - p[2])); p = r; } const o = lerp(a[37], a[38], 0.5); return a.map((v) => v - o); });
  const arc = (th, y) => { const j = clamp((y - 0.24) / 0.89) * NY, j0 = Math.min(NY - 1, j | 0), i = clamp((th - 30) / 150) * NT, i0 = Math.min(NT - 1, i | 0), f = i - i0; return lerp(lerp(arcs[j0][i0], arcs[j0][i0 + 1], f), lerp(arcs[j0 + 1][i0], arcs[j0 + 1][i0 + 1], f), j - j0); };
  /** 在高度 y、角度 a~b 之間，依弧長比例 u 取 θ（格線與下擺沿布均勻） */
  const thArc = (a, b, u, y) => { const t = lerp(arc(a, y), arc(b, y), u); let l = a, h = b; for (let i = 0; i < 16; i++) { const m = (l + h) / 2; arc(m, y) < t ? (l = m) : (h = m); } return (l + h) / 2; };
  // 圖集分區 [px, py, 寬, 高, X最小值, Y最大值]
  const REG = { coat: [6, 20, 860, 2010, -0.165, 1.115], lotus: [880, 20, 650, 1720, 0.005, 1.115], front: [1545, 20, 480, 990, -0.082, 1.115], under: [1545, 1030, 250, 830, -0.095, 1.115], lining: [1810, 1030, 228, 1000, 0, 1.115] };
  const px = (r, x, y) => [REG[r][0] + (x - REG[r][4]) * PPM, REG[r][1] + (REG[r][5] - y) * PPM], uvOf = (a) => [a[0] / AT, 1 - a[1] / AT];
  const liningUV = (y, s) => [(REG.lining[0] + 8 + clamp(s) * 212) / AT, 1 - (REG.lining[1] + clamp((1.115 - y) / 0.87) * 990 + 4) / AT];
  /** 平滑曲線描邊 */
  const pen0 = (x, pts, w, closed = false, fill = null) => { const n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]); x.beginPath(); x.moveTo(...pts[0]); for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); x.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } if (fill) { const s = x.fillStyle; x.fillStyle = fill; x.fill(); x.fillStyle = s; } if (w) { x.lineWidth = w; x.stroke(); } };
  const pen = pen0, region = (x, r, fn) => { const [a, b, w, h] = REG[r]; x.save(); x.beginPath(); x.rect(a - 5, b - 18, w + 10, h + 24); x.clip(); fn(a, b, w, h); x.restore(); };
  const refW = tab1([[0.268, 0.305], [0.52, 0.2575], [0.728, 0.209]]), ctC = (a, b) => { const X = (1251 - a) / 600, y = (1412 - b) / 600, t = (refW(y) - X) / (refW(y) - 0.1475); return px('coat', lerp(arc(88, y) + 0.004, arc(thInner(y), y), t), y); }; // 背視圖長擺 → 攤平（避免體側壓縮）
  const bkC = (r) => (a, b) => { const X = (1251 - a) / 600, y = (1412 - b) / 600; return px(r, arc(thBack(X, y), y), y); }; // 背視圖像素 → 貼圖
  const sdC = (a, b) => { const y = (1412 - b) / 600; return px('coat', arc(thSide((785 - a) / 600, y), y), y); }; // 側視圖像素 → 貼圖
  const ftC = (r) => (a, b) => px(r, (a - 351) / 600, (1412 - b) / 600);
  const mapPts = (f, pts) => pts.map((p) => f(...p));

  // 刺繡（mask 與底色共用同一組筆畫）
  const embroider = (x, C, fat = 0) => { const pen = (c, p, w, ...r) => pen0(c, p, w + fat, ...r);
    x.lineCap = x.lineJoin = 'round';
    region(x, 'coat', () => { // 長擺：雲紋 + 水藤
      const b = ctC, S = (w, ...p) => pen(x, mapPts(b, p), w); x.strokeStyle = C.cool;
      S(6.5, [1110, 1036], [1112, 1048], [1118, 1056], [1125, 1057], [1130, 1052], [1130, 1046], [1125, 1044], [1122, 1048]);
      S(7.5, [1107, 1059], [1115, 1064], [1120, 1074], [1117, 1086], [1109, 1096], [1102, 1108], [1099, 1121]);
      S(7.5, [1139, 1090], [1129, 1096], [1120, 1105], [1115, 1114], [1113, 1123]); x.strokeStyle = C.cloud;
      S(8, [1086, 1130], [1093, 1124], [1104, 1122], [1114, 1125], [1122, 1133], [1126, 1143], [1125, 1151]);
      S(8, [1124, 1152], [1131, 1149], [1138, 1152], [1143, 1157]); S(8, [1143, 1156], [1150, 1157], [1156, 1161], [1160, 1167]);
      const curl = (cx, cy, r0, a0, turns, dir, lead) => { const c = ctC(cx, cy), pts = mapPts(ctC, lead); for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + dir * turns * 6.2832 * t, R = r0 * 3.83 * lerp(1, 0.24, Math.pow(t, 0.85)); pts.push([c[0] + Math.cos(a) * R * 1.12, c[1] + Math.sin(a) * R]); } pen(x, pts, 8); };
      curl(1103, 1149, 13, -2.7, 1.45, 1, [[1079, 1149], [1085, 1143]]);
      curl(1121, 1171, 13, 1.75, 1.45, -1, [[1078, 1170], [1087, 1173], [1096, 1172], [1101, 1178], [1109, 1183]]);
      S(8, [1077, 1184], [1084, 1182], [1091, 1183], [1099, 1189], [1111, 1192], [1124, 1189], [1135, 1181], [1144, 1174], [1152, 1172], [1162, 1175]);
      x.strokeStyle = C.side; const S2 = (w, ...p) => pen(x, mapPts(sdC, p), w); // 側片金線流紋
      S2(7, [772, 896], [780, 912], [788, 926], [798, 938], [808, 951], [820, 965], [832, 980], [842, 994]); S2(5, [779, 905], [787, 914], [794, 921], [801, 923]);
      S2(6, [789, 927], [797, 933], [805, 931], [810, 926], [807, 920], [805, 914], [808, 910], [814, 913], [817, 921], [819, 930], [826, 934]);
      S2(6, [793, 935], [803, 942], [815, 945], [827, 951], [836, 953]); S2(5.5, [806, 948], [817, 958], [827, 968], [837, 975]); S2(4.5, [811, 929], [818, 929], [824, 931]);
    });
    region(x, 'lotus', () => { // 後中擺：蓮花 + 捲草
      const b = bkC('lotus'), S = (w, ...p) => pen(x, mapPts(b, p), w), K = (...p) => pen(x, mapPts(b, p), 6.2); x.strokeStyle = C.thread;
      S(7.5, [1164, 1008], [1168, 1019], [1175, 1031], [1178, 1041], [1174, 1050], [1167, 1055], [1160, 1052], [1157, 1045], [1159, 1038], [1165, 1036], [1169, 1040], [1167, 1045], [1163, 1045]);
      const mid = mapPts(b, [[1185, 1071], [1190, 1079], [1192.5, 1087], [1190, 1093], [1183, 1098], [1177, 1094], [1174, 1087], [1177, 1079]]);
      K([1176, 1076], [1181, 1070], [1187.5, 1064.5]); K([1187.5, 1064.5], [1190, 1070], [1192.5, 1077]); // 中瓣外緣
      K([1175.5, 1077], [1173, 1070], [1169.5, 1066]); K([1169.5, 1066], [1166.5, 1074], [1167, 1083], [1173, 1093], [1179, 1097]); K([1167, 1081], [1161, 1077], [1154.5, 1076]); K([1154.5, 1076], [1158, 1085], [1165, 1092], [1177, 1097]);
      K([1193, 1077], [1198, 1075], [1204.5, 1074.5]); K([1204.5, 1074.5], [1203, 1082], [1198, 1090], [1188, 1097]); K([1202, 1088], [1207, 1088], [1213, 1089.5]); K([1213, 1089.5], [1206, 1096], [1196, 1099], [1185, 1098]);
      K([1163, 1093], [1158, 1095.5], [1155, 1098]); K([1155, 1098], [1163, 1102], [1172, 1102], [1181, 1097]); K([1200, 1100], [1203, 1104], [1205, 1108]); K([1205, 1108], [1196, 1109], [1189, 1106], [1184, 1099]);
      K([1175, 1102], [1176, 1107], [1179.5, 1110]); K([1179.5, 1110], [1184, 1107], [1185.5, 1103]); pen(x, mid, 6.2, true, C.petal);
      S(7.5, [1148, 1100], [1157, 1106], [1165, 1115], [1171, 1126], [1174, 1138]); S(7.5, [1208, 1126], [1204, 1119], [1197, 1117], [1190, 1119], [1186, 1127], [1188, 1138], [1196, 1149], [1206, 1157]);
      S(7, [1199, 1123], [1195, 1129], [1197, 1137], [1203, 1143], [1208, 1147]);
    });
    region(x, 'front', () => { // 前片：捲浪
      const f = ftC('front'), S = (w, ...p) => pen(x, mapPts(f, p), w); x.strokeStyle = C.wave;
      S(6.5, [329, 921], [333, 918], [337, 920], [339, 924], [337, 927]); S(8, [392, 897], [383, 898], [374, 901], [366, 907], [360, 915], [358, 924], [360, 932]); S(5, [388, 903], [380, 902], [373, 904]);
      S(7.5, [378, 913], [372, 914], [369, 919], [371, 925], [378, 928], [386, 926], [391, 919], [390, 911], [386, 905]);
      S(8, [357, 926], [350, 926], [343, 930], [338, 936], [336, 943], [338, 950], [344, 954], [351, 954], [356, 951]); S(7, [343, 932], [348, 934], [354, 931], [362, 930], [371, 933], [378, 940], [381, 949], [378, 959], [372, 966], [364, 973], [352, 979], [338, 983]);
      S(7, [352, 932], [361, 931], [369, 936], [374, 944], [374, 953], [370, 961], [362, 969], [350, 976], [337, 979]);
      S(8, [355, 949], [353, 945], [354, 941], [359, 941], [364, 946], [365, 953], [361, 961], [354, 968], [345, 972], [336, 975]); S(6, [345, 942], [343, 945], [344, 950]); S(6, [335, 965], [343, 966], [351, 965]);
      S(7, [379, 955], [384, 951], [391, 950], [398, 952], [404, 958]);
    });
    region(x, 'under', () => { const f = ftC('under'), S = (w, ...p) => pen(x, mapPts(f, p), w); x.strokeStyle = C.under; S(4, [306, 941], [309, 930], [315, 922], [317, 914]); S(4, [309, 930], [306, 924], [308, 918]); S(4, [311, 934], [317, 930], [321, 924]); S(4, [308, 938], [314, 938], [319, 935], [320, 930], [316, 929]); });
  };
  /** 兩端收尖的楔形 */
  const wedge = (y, pts, w, skew = 0) => { const f = kit.curve(pts.map((p) => [p[0], p[1], 0])), L = [], R = []; for (let i = 0; i <= 20; i++) { const t = i / 20, p = f(t), T = f.tangent(t), h = w * Math.pow(Math.sin(Math.PI * Math.pow(clamp(t, 0.02, 0.98), 1 + skew)), 0.7); L.push([p.x - T.y * h * 0.5, p.y + T.x * h * 0.5]); R.unshift([p.x + T.y * h * 0.5, p.y - T.x * h * 0.5]); } y.beginPath(); [...L, ...R].forEach((p, i) => (i ? y.lineTo(...p) : y.moveTo(...p))); y.fill(); };
  /** 柔和布褶陰影：先在低解析畫布畫楔形，再放大（=模糊）。items: [路徑, 最大寬, 'r,g,b', 濃度] */
  const softLayer = (x, size, items, div = 14) => {
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(size / div); const y = c.getContext('2d', { willReadFrequently: true }); y.scale(1 / div, 1 / div);
    for (const [pts, w, color, k] of items) for (const m of [1, 0.55]) { y.fillStyle = `rgba(${color},${k * 0.55})`; wedge(y, pts, w * m); }
    x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, c.width * div, c.height * div); x.restore();
  };
  /** 衣褶：寬而柔的暗面 + 一道俐落的褶線（賽璐璐式），以「正片疊底」上色，白、青、藏青底色上都成立。items: [路徑, 寬, 濃度, 褶線偏移] */
  const folds = (x, items) => {
    x.save(); x.globalCompositeOperation = 'multiply'; softLayer(x, AT, items.map(([p, w, k]) => [p, w, '132,142,196', k * 0.62]), 10);
    for (const [p, w, k, d = 0] of items) { x.fillStyle = `rgba(150,160,208,${k * 0.62})`; wedge(x, p.map((q) => [q[0] + d, q[1]]), w * 0.17, 0.35); } x.restore();
  };
  const lineAt = (r, th, y0, y1, d = 0) => Array.from({ length: 26 }, (_, i) => { const y = lerp(y0, y1, i / 25), p = px(r, arc(typeof th === 'function' ? th(y) : th, y) + d, y); return p; });
  const foldLine = (r, q, y0, y1) => lineAt(r, (y) => thOf(q, y), y0, y1);

  const clothMap = tex(AT, AT, (x) => {
    x.fillStyle = PAL.white; x.fillRect(0, 0, AT, AT); x.lineCap = 'round';
    region(x, 'coat', (a, b, w, h) => {
      motif.vgrad(x, a - 6, b, w + 12, 0.865 * PPM, [[0, PAL.white], [0.30, PAL.white], [0.43, '#dfeaf0'], [0.54, '#b0d1d5'], [0.65, '#8bb9bd'], [0.735, '#719ead'], [0.81, '#607a9b'], [0.89, '#535a82'], [1, '#4a4e78']]);
      // 側片（A 縫之前）維持白色，往尖端微帶冰藍
      const L = lineAt('coat', thA, 1.12, 0.62); x.save(); x.beginPath(); x.moveTo(a - 6, b - 20); x.lineTo(...L[0]); L.forEach((p) => x.lineTo(...p)); x.lineTo(a - 6, L[25][1]); x.closePath(); x.clip(); motif.vgrad(x, a - 6, b, w, 0.5 * PPM, [[0, PAL.white], [0.55, PAL.white], [1, '#e2eaf0']]); x.restore();
      softLayer(x, AT, [[lineAt('coat', thA, 1.09, 0.66, -0.007), 44, '176,180,208', 0.42]]); softLayer(x, AT, [[lineAt('coat', thB, 1.09, 0.50, -0.012), 75, '120,130,175', 0.34]]);
      const vq = (k) => (y) => 1 - k / (2.55 + 0.25 * (1 - y)), F = (q, y0, y1, d = 0) => lineAt('coat', (y) => thOf(typeof q === 'function' ? q(y) : q, y), y0, y1, d); // 摺谷位置與立體摺浪一致
      folds(x, [[F(vq(1.5), 0.30, 0.97), 62, 0.60, 9], [F(vq(2.5), 0.30, 0.66), 36, 0.42, 5], [F(0.235, 0.31, 0.60, 0.004), 40, 0.38, -6], [F(0.33, 1.02, 0.70), 40, 0.34, 6], [F(0.545, 0.35, 0.72), 38, 0.42, -5], [F(0.14, 1.0, 0.76), 26, 0.28, 4]]);
      x.save(); x.globalCompositeOperation = 'screen'; softLayer(x, AT, [[F(vq(1), 0.29, 0.62), 40, '150,190,205', 0.26], [F(vq(2), 0.29, 0.58), 40, '150,190,205', 0.24]]); x.restore();
    });
    region(x, 'lotus', (a, b, w) => {
      motif.vgrad(x, a - 6, b, w + 12, 0.74 * PPM, [[0, PAL.white], [0.37, PAL.white], [0.50, '#e0ebf0'], [0.63, '#b4d4d7'], [0.77, '#8fbabd'], [0.90, '#719ea9'], [1, '#5f8d9d']]);
      const F = (q, y0, y1, d = 0) => lineAt('lotus', (y) => thOf(typeof q === 'function' ? q(y) : q, y), y0, y1, d);
      folds(x, [[F((y) => 1 - 0.5 / (2.55 + 0.25 * (1 - y)), 0.41, 0.92), 48, 0.46, 6], [F(0.70, 1.03, 0.60), 40, 0.40, -5], [F(0.90, 0.99, 0.62), 34, 0.34, 5], [F(0.655, 0.47, 0.70), 30, 0.32, 4]]);
      softLayer(x, AT, [[lineAt('lotus', 176, 1.07, 0.86), 68, '150,156,196', 0.26]]);
    });
    region(x, 'front', (a, b, w) => {
      motif.vgrad(x, a - 6, b, w + 12, 0.42 * PPM, [[0, PAL.white], [0.40, PAL.white], [0.55, '#e4edf2'], [0.70, '#c0dae0'], [0.85, '#9cc5cb'], [1, '#84b4bb']]);
      const f = ftC('front'); folds(x, [[mapPts(f, [[328, 771], [345, 784], [366, 789], [390, 776]]), 30, 0.34, 0], [mapPts(f, [[334, 800], [345, 842], [356, 890]]), 30, 0.36, 4], [mapPts(f, [[388, 832], [371, 868], [356, 912], [350, 962]]), 34, 0.40, -4], [mapPts(f, [[396, 800], [398, 850], [394, 900]]), 22, 0.26, 3]]);
    });
    region(x, 'under', (a, b, w) => { motif.vgrad(x, a - 6, b, w + 12, 0.36 * PPM, [[0, PAL.tealDeep], [0.35, '#3f838a'], [1, '#5fa5a6']]); const f = ftC('under'); softLayer(x, AT, [[mapPts(f, [[309, 800], [309, 870], [311, 940]]), 24, '24,70,90', 0.34]]); });
    region(x, 'lining', (a, b, w, h) => { // 內襯：上深下淺，畫入由下往上的亮褶
      motif.vgrad(x, a - 6, b - 4, w + 12, h + 10, [[0, '#6f868f'], [0.40, '#7f9ba4'], [0.62, '#8cb0b5'], [1, '#a2c8c6']]);
      x.fillStyle = 'rgba(188,222,220,0.20)'; for (const [c, t, ww] of [[0.18, 0.50, 30], [0.36, 0.60, 22], [0.62, 0.52, 34], [0.86, 0.62, 26]]) for (let i = 0; i < 4; i++) { const k = 1 - i * 0.2; x.beginPath(); x.moveTo(a + c * w, b + h * (t + 0.03 * i)); x.lineTo(a + c * w - ww * k, b + h + 8); x.lineTo(a + c * w + ww * 0.8 * k, b + h + 8); x.fill(); }
    });
    x.save(); x.translate(1.6, 2.6); embroider(x, { cool: 'rgba(70,120,140,0.30)', cloud: 'rgba(30,34,72,0.55)', side: 'rgba(150,140,150,0.35)', thread: 'rgba(40,92,112,0.55)', petal: null, wave: 'rgba(52,108,128,0.42)', under: 'rgba(20,60,70,0.4)' }, 2.6); x.restore(); // 繡線下的細影，讓紋樣在遠處仍俐落
    embroider(x, { cool: 'rgba(196,216,212,0.72)', cloud: 'rgba(240,226,186,1)', side: 'rgba(222,203,150,0.88)', thread: 'rgba(248,236,198,1)', petal: 'rgba(120,170,176,0.35)', wave: 'rgba(244,242,220,0.98)', under: 'rgba(170,196,150,0.40)' });
  });
  const clothMask = tex(AT / 2, AT / 2, (x) => {
    x.scale(0.5, 0.5); x.fillStyle = '#00ff00'; x.fillRect(0, 0, AT, AT);
    // AO：腰封下緣、縫線旁、蓮花擺下方
    for (const r of ['coat', 'lotus', 'front', 'under']) region(x, r, (a, b, w) => motif.vgrad(x, a - 6, b - 18, w + 12, 18 + 0.10 * PPM, [[0, '#009000'], [0.45, '#00b000'], [0.75, '#00e000'], [1, '#00ff00']]));
    region(x, 'coat', () => { softLayer(x, AT, [[lineAt('coat', thB, 1.06, 0.50, -0.004), 68, '0,120,0', 0.31]]); softLayer(x, AT, [[lineAt('coat', thA, 1.06, 0.67, -0.003), 37, '0,130,0', 0.34]]); });
    region(x, 'lining', (a, b, w, h) => motif.vgrad(x, a - 6, b - 4, w + 12, h + 10, [[0, '#007000'], [0.45, '#00a800'], [0.8, '#00f000'], [1, '#00ff00']]));
    embroider(x, { cool: 'rgb(40,255,0)', cloud: 'rgb(90,255,0)', side: 'rgb(110,255,0)', thread: 'rgb(110,255,0)', petal: null, wave: 'rgb(60,255,0)', under: 'rgb(50,255,0)' });
  }, false);
  const cloth = toon({ name: 'skirt_cloth', kind: 'silk', map: clothMap, mask: clothMask, recv: 0.6, hook: { shade: 'if (vUv.x > .883 && vUv.y < .498) lit = smoothstep(uThr-.14, uThr+.14, x) * mix(1., shadow, .45);' } });

  // ───────────────────────── 5. 外裙長擺 ─────────────────────────
  {
    // 下擺：外尖角 → 雲頭凹點 → 內角（背視圖量測），兩段外凸弧
    const CUSP = 10 / 24, sx = (u) => (0.305 - cone(thArc(thLead(0.31), thInner(0.33), u, 0.31), 0.31, 0, 0)[0]) / 0.154, sc = sx(CUSP), hemS = (s) => (s < sc ? lerp(0.267, 0.330, Math.max(0, s) / sc) - 0.0085 * Math.sin(Math.PI * clamp(s / sc)) : lerp(0.330, 0.376, clamp((s - sc) / (1 - sc))) - 0.012 * Math.sin(Math.PI * clamp((s - sc) / (1 - sc)))), hem = (u) => hemS(sx(u));
    const NU = 24, NV = 20, VE = 1.22; // 10/24：凹點落在格線上；VE：靠腰處列距較密，貼著腰封收攏才不會露出內層
    const C = (u, v) => { const y = lerp(1.108, hem(u), Math.pow(v, VE)); return [thArc(thLead(y), thInner(y), u, y), y]; };
    const P = (th, y) => tuck(cone(th, y), 0.0040);
    const g = sheet(C, P, NU, NV, { UV: (th, y, back) => (back ? liningUV(y, qOf(th, y) * 1.05) : uvOf(px('coat', arc(th, y), y))) });
    addPair(g, cloth, wOuter, { name: 'skirt_outer', shade: (p, i) => (g.userData.back[i] ? lerp(0.80, 1.0, smooth(0.75, 0.35, p[1])) : 1) });
    const lead = densify([[0, 0.089], [0, 1], [CUSP, 1], [1, 1], [1, 0.70]], [NV - 1, 10, 14, 6]);
    addPair(band(g, lead, 0.0118, [1, 0], {}), gold, wOuter, { name: 'gold' });
    // 側縫 A 金條：以 y 為參數反求 u
    const pathA = Array.from({ length: 27 }, (_, i) => { const y = lerp(1.09, 0.672, Math.pow(i / 26, 0.75)), l = arc(thLead(y), y), u = (arc(thA(y), y) - l) / (arc(thInner(y), y) - l); return [u, Math.pow((1.108 - y) / (1.108 - hem(u)), 1 / VE)]; });
    addPair(band(g, pathA, (t) => 0.0105 * lerp(1, 0.25, smooth(0.86, 1, t)), [1, 0], { edge: false, h: 0.0026 }), gold, wOuter, { name: 'gold' });
  }

  // ───────────────────────── 6. 後中蓮花雙擺 + 開衩金飾 ─────────────────────────
  await rest();
  {
    const hem = (u) => lerp(0.490, 0.393, u) - 0.010 * Math.sin(Math.PI * u);
    const C = (u, v) => { const y = lerp(1.106, hem(u), Math.pow(v, 1.2)); return [thArc(thB(y), thSlit(y), u, y), y]; }, off = (y) => lerp(0.0030, 0.0075, smooth(1.07, 0.98, y)) + 0.004 * smooth(0.7, 0.42, y), P = (th, y) => tuck(cone(th, y, off(y)), 0.0052);
    const g = sheet(C, P, 12, 18, { UV: (th, y, back) => (back ? liningUV(y, qOf(th, y) * 1.05) : uvOf(px('lotus', arc(th, y), y))) });
    addPair(g, cloth, wOuter, { name: 'skirt_lotus', outlineScale: (p, i) => (g.userData.q[i][0] > 179.9 ? 0.02 : 1), shade: (p, i) => (g.userData.back[i] ? 0.85 : 1) });
    const vs = Math.pow((1.106 - 0.905) / (1.106 - hem(1)), 1 / 1.2);
    addPair(band(g, densify([[0, 1 / 18], [0, 1], [1, 1], [1, vs]], [17, 12, 14]), 0.0108, [1, 0], { h: 0.0026 }), gold, wOuter, { name: 'gold' });
    // 開衩頂端的火焰雲頭：兩股交叉 + 兩側捲鬚（背視圖放大座標 → 世界）
    const S = (pts) => pts.map(([a, b]) => { const x = (a - 655) / 3000, y = (3660 - b) / 3000, s = x < 0 ? -1 : 1, ax = Math.abs(x), th = thBack(ax, y), p = cone(th, y, off(y) + 0.0026), n = [Math.sin(th * RAD) * 0.6 * s, 0, -1]; return { p: [p[0] * s, p[1], p[2]], n }; });
    const wAt = (p) => { const s = p[0] < 0; const W = (q) => top4(wOuter(thBack(q[0], q[1]), q[1], q)); return s ? kit.mirrorSkin(W)(p, 0, [0, 0]) : W(p); };
    const strandR = [[649, 728], [676, 766], [694, 802], [701, 832], [690, 860], [668, 884], [648, 908], [636, 936], [627, 968]], curlR = [[664, 896], [682, 880], [706, 870], [730, 878], [739, 899], [729, 917], [713, 916], [709, 904]];
    for (const k of [1, -1]) { const f = (l) => l.map(([a, b]) => [655 + (a - 655) * k, b]); rig.add(kit.piping(S(f(strandR)), 0.0036, k > 0 ? 0.0024 : 0.0018, { segs: 18, radial: 5, lift: k > 0 ? 0.0006 : 0 }), gold, { skin: wAt }); rig.add(kit.piping(S(f(curlR)), (t) => lerp(0.0032, 0.0022, t), 0.0018, { segs: 15, radial: 5 }), gold, { skin: wAt }); }
  }

  // ───────────────────────── 7. 前片 + 青色襯片 ─────────────────────────
  await rest();
  {
    const xL = tab1([[0.70, -0.0385], [0.73, -0.0415], [0.853, -0.0525], [0.907, -0.0555], [1.0, -0.055], [1.10, -0.050]]), xR = tab1([[0.72, 0.1055], [0.77, 0.104], [0.853, 0.0967], [0.930, 0.0902], [0.965, 0.0905], [1.02, 0.0915], [1.06, 0.089], [1.10, 0.083]]);
    const hem = (u) => lerp(0.7015, 0.768, u) - 0.007 * Math.sin(Math.PI * u), C = (u, v) => { const y = lerp(1.106, hem(u), v); return [lerp(xL(y), xR(y), u), y]; }, P = (x, y) => tuck(frontPt(x, y), 0.0028);
    const g = sheet(C, P, 13, 14, { UV: (x, y, back) => (back ? liningUV(y - 0.2, x * 5 + 0.5) : uvOf(px('front', x, y))) });
    addOne(g, cloth, wFront, { name: 'skirt_front' });
    for (const [u, d] of [[0, 1], [1, -1]]) addOne(band(g, densify([[u, 1 / 14], [u, 1]], 13), 0.0112, [d, 0], {}), gold, wFront, { name: 'gold' });
    addOne(band(g, densify([[0, 1], [1, 1]], 13), 0.0036, [0, -1], {}), gold, wFront, { name: 'gold' });
    const uL = tab1([[0.77, -0.0818], [0.98, -0.0818], [1.06, -0.072], [1.10, -0.066]]), uh = (u) => lerp(0.780, 0.758, u), Cu = (u, v) => { const y = lerp(1.10, uh(u), v); return [lerp(uL(y), 0.004, u), y]; }, Pu = (x, y) => tuck(frontPt(x, y, -0.0062), 0.0016);
    addOne(sheet(Cu, Pu, 5, 10, { UV: (x, y, back) => (back ? liningUV(y, 0.5) : uvOf(px('under', x, y))) }), cloth, wFront, { name: 'skirt_under' });
  }

  // ───────────────────────── 8. 藏青百褶短裙褲 ─────────────────────────
  // 左右各一只褲管：腰圍 → 百褶外片(A，前中→外側→後中) + 內襠片(B)。每只褲管跟著自己的大腿走，抬腿時裙口依然完整、兩腿之間乾淨。
  await rest();
  {
    const NAVY = table([[0.74, 0.158, 0.0960, -0.1000], [0.80, 0.1530, 0.0935, -0.1000], [0.86, 0.1470, 0.0930, -0.0990], [0.92, 0.1425, 0.0930, -0.0970], [1.0, 0.1225, 0.0910, -0.0815], [1.06, 0.1045, 0.0865, -0.0635], [1.10, 0.0975, 0.0850, -0.0545]]), NP = 12, PC = 4, NS = NP * PC, TH = 0.0026;
    const sup = (a, w, h, n = 2.3) => { const s = Math.sin(a * RAD), c = Math.cos(a * RAD), r = Math.pow(Math.pow(Math.abs(s), n) + Math.pow(Math.abs(c), n), -1 / n); return [s * r * w, c * r * h]; };
    const sm01 = (t) => Math.sin(Math.PI * clamp(t)), edge = (s) => smooth(0, 0.17, Math.min(s, 1 - s)); // 0 = 前/後中縫，1 = 外側
    const pleat = (s) => { const t = (s * NP) % 1; return t < 0.7 ? smooth(0, 0.7, t) : 1 - smooth(0.7, 1, t); };
    // 裙口高度：外側 .80、往內側緩降包住褲襠、後方略低；每褶一個圓弧小波
    const hemY = (s) => lerp(0.762, lerp(0.801, 0.764, smooth(0.52, 0.86, s)), edge(s)) - 0.0042 * pleat(s) * edge(s);
    const ROW = [1.082, 1.056, 1.030, 0.965, 0.888], snug = (p) => { const lim = lerp(0.010, -0.0050, smooth(0.99, 1.055, p[1])); if (p[1] < 0.99 || anat.bodySDF(p) <= lim) return p; const q = anat.project(p, lim, anat.bodySDF, 5).p; return [q[0], p[1], q[2]]; }; // 上緣完全收在外裙與前片之內
    const rowY = (s, j) => (j < 5 ? ROW[j] : lerp(lerp(0.802, 0.846, edge(s)), hemY(s), (j - 5) / 2)), rowM = (s, j) => lerp([0, 0, 0, 0, 0, 0, 0.55, 1][j], [0, 0, 0, 0, 0.10, 0.45, 0.8, 1][j], edge(s));
    const tubeP = (a, y) => { const [w, zf, zb] = NAVY(y), [x, z] = sup(a, (w - 0.0015) / 2, (zf - zb) / 2); return [(w + 0.0015) / 2 + x, z + (zf + zb) / 2]; };
    /** 露出來的窗口保留蓬度；被前片、外裙蓋住的部分貼身，抬腿時才不會頂到外層 */
    const settle = (p, sg, s, y) => { const x = p[0] * sg, front = smooth(0.02, -0.03, p[2]) * 0 + smooth(-0.01, 0.03, p[2]), hF = smooth(-0.082, -0.050, x) * smooth(0.104, 0.074, x) * front, th = Math.atan2(p[0], p[2]) / RAD, hB = smooth(thLead(y) + 2, thLead(y) + 16, th) * 0.8, k = Math.max(hF, hB) * smooth(1.05, 1.0, y); const c = lerp(0.0125, 0.0072, smooth(0.030, 0.085, Math.abs(p[0]))) * lerp(0.6, 1, smooth(0.93, 0.86, y)), d = anat.bodySDF(p), t = d < c ? 1 : k; if (t <= 0) return p; const q = anat.project(p, c, anat.bodySDF, 4).p; return [Math.max(0.0012, lerp(p[0], q[0], t)), p[1], lerp(p[2], q[2], t)]; };
    const map = tex(1024, 512, (x, W, H) => { // u = 沿裙口、v = 離裙口的高度(0~.32m)
      motif.vgrad(x, 0, 0, W, H, [[0, PAL.navyDeep], [0.55, PAL.navy], [0.9, '#42456f'], [1, PAL.navy]]);
      for (let i = 0; i < NP; i++) { const a = (i + 0.72) / NP * W, w = W / NP, g = x.createLinearGradient(a - w * 0.6, 0, a, 0); g.addColorStop(0, 'rgba(118,121,172,0)'); g.addColorStop(1, 'rgba(118,121,172,0.34)'); x.fillStyle = g; x.fillRect(a - w * 0.6, 0, w * 0.6, H); const d = x.createLinearGradient(a, 0, a + w * 0.28, 0); d.addColorStop(0, 'rgba(26,26,54,0.62)'); d.addColorStop(1, 'rgba(26,26,54,0)'); x.fillStyle = d; x.fillRect(a, 0, w * 0.28, H); }
      x.fillStyle = PAL.goldDeep; x.fillRect(0, H - 29.5, W, 6.5); x.fillStyle = PAL.gold; x.fillRect(0, H - 29, W, 5);
    });
    const mat = toon({ name: 'skirt_navy', kind: 'cloth', map });
    for (const sg of [1, -1]) {
      const PA = (s, j) => { const y = rowY(s, j), [w, zf, zb] = NAVY(y), [x0, z0] = sup(180 * s, w, (zf - zb) / 2), t = tubeP(lerp(-38, 218, s), y), m = rowM(s, j), e = edge(s); let p = [lerp(x0, t[0], m), y, lerp(z0 + (zf + zb) / 2, t[1], m)];
        const l = Math.hypot(p[0] - 0.07 * m, p[2]) || 1, d = 0.0085 * smooth(1.0, 0.80, y) * (pleat(s) - 0.45) * e; p[0] += (p[0] - 0.07 * m) / l * d; p[2] += p[2] / l * d; p = settle(snug(p), sg, s, y); if (s === 0 || s === 1) { if (j <= 5) p[0] = 0; } return [p[0] * sg, p[1], p[2]]; };
      const uvA = (s, y, b) => [clamp(s, 0.002, 0.998), b ? 0.55 : clamp((y - hemY(s)) / 0.32)];
      const wt = (inner) => (a, b, p) => { const x = p[0] + (inner ? sg * 0.012 * smooth(0, 0.0012, Math.abs(p[0])) : 0), r = inner ? 0.018 : lerp(0.018, 0.023, smooth(0.02, 0.07, Math.abs(p[2]))), l = smooth(-r, r, x), k = smooth(0.925, 0.815, p[1]); return mixW(p[1] > 0.93 ? anat.bodyWeights(p) : [['hips', 1]], [['L_thigh', l], ['R_thigh', 1 - l]], k); };
      const jOf = (v) => Math.round(v * 7), A = sheet((u, v) => [u, rowY(u, jOf(v)), jOf(v)], (s, y, j) => PA(s, j), NS, 7, { thickness: TH, flip: sg > 0, back: 5, rims: 'b', UV: uvA });
      rig.add(A, mat, { name: 'skirt_navy', skin: skinOf(A, wt(false)), outlineScale: (p) => smooth(1.02, 0.97, p[1]), shade: (p, i) => (A.userData.back[i] ? 0.45 : 1) });
      // 內襠：上緣是兩管共用的褲襠弧線，左右緣與 A 的前後中縫同點
      const e0 = [5, 6, 7].map((j) => PA(1, j)), e1 = [5, 6, 7].map((j) => PA(0, j)), NB = 9;
      const PB = (t, v) => { const j = Math.round(v * 2); if (t === 0) return e0[j]; if (t === 1) return e1[j]; const y0 = 0.7655 + (0.802 - 0.7655) * Math.pow(Math.abs(2 * t - 1), 2.4), y1 = 0.7535 + 0.0085 * Math.pow(Math.abs(2 * t - 1), 2), z0 = lerp(e0[0][2], e1[0][2], t), q = tubeP(lerp(218, 322, t), 0.762), b = j / 2; return [lerp(0, q[0], Math.sqrt(b)) * sg, lerp(y0, y1, b), lerp(z0, q[1], b)]; };
      const B = sheet((t, v) => [t, v], PB, NB, 2, { thickness: TH, flip: sg > 0, rims: 'b', UV: (t, v, b) => [0.004 + 0.02 * t, b ? 0.55 : (1 - v) * 0.10] });
      rig.add(B, mat, { name: 'skirt_navy', skin: skinOf(B, wt(true)), shade: (p, i) => (B.userData.back[i] ? 0.4 : 0.72) });
    }
  }

  // ───────────────────────── 9. 青色紗帶材質 ─────────────────────────
  await rest();
  const ST = 1024, SR = { sash: [8, 8, 470, 1008], long: [500, 8, 240, 1008], f0: [764, 8, 120, 500], f1: [896, 8, 120, 700] };
  const sUV = (r, u, v) => { const [a, b, w, h] = SR[r]; return [(a + clamp(u) * w) / ST, 1 - (b + clamp(v) * h) / ST]; };
  const sDraw = (x, C, mask) => {
    const reg = (r, fn) => { const [a, b, w, h] = SR[r]; x.save(); x.beginPath(); x.rect(a - 6, b - 8, w + 12, h + 14); x.clip(); x.translate(a, b); fn(w, h); x.restore(); };
    x.lineCap = x.lineJoin = 'round';
    if (!mask) {
      reg('sash', (w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#8fc3c4'); g.addColorStop(0.3, '#a9d6d4'); g.addColorStop(0.7, '#98cbcb'); g.addColorStop(1, '#7fb4b9'); x.fillStyle = g; x.fillRect(-8, -8, w + 16, h + 16); for (const [c, s, k] of [[0.24, 26, 0.10], [0.52, 34, 0.11], [0.80, 30, 0.12]]) { const pts = Array.from({ length: 9 }, (_, i) => [w * (c + 0.05 * Math.sin(i * 1.3 + c * 9)), h * i / 8]); softLayer(x, ST, [[pts, s * 1.6, '70,128,142', k * 2.6]]); } });
      reg('long', (w, h) => { motif.vgrad(x, -8, -8, w + 16, h + 16, [[0, '#9bcccb'], [0.45, '#94c8c8'], [0.7, '#7fb5b8'], [0.89, '#8fbcb6'], [0.93, '#d9c491'], [1, '#e2c98f']]); softLayer(x, ST, [[[[w * 0.3, 0], [w * 0.36, h * 0.3], [w * 0.3, h * 0.6]], 68, '70,128,142', 0.26]]); });
      for (const r of ['f0', 'f1']) reg(r, (w, h) => { motif.vgrad(x, -8, -8, w + 16, h + 16, [[0, '#9fd0ce'], [0.45, '#a9d3cd'], [0.75, '#b9cfb6'], [1, '#d8cfae']]); softLayer(x, ST, [[[[w * 0.4, 0], [w * 0.46, h * 0.25], [w * 0.38, h * 0.5]], 37, '70,128,142', 0.31]]); });
    }
    const [cx, cy, sx, sy] = [0, 0, 1, 1];
    reg('long', (w0, h) => { // 飄帶末端藤紋（仿背視圖）：a 0 外側→1 內側、b 以帶寬為單位由 62% 處往下；先把貼圖縮成等比再描
      const w = 66, f = (a, b) => [w * (1 - a), h * 0.60 + b * w]; x.scale(w0 / w, 1); x.strokeStyle = C.vine; const S = (q, ...p) => pen(x, mapPts(f, p), q);
      S(5, [0.42, 0.0], [0.30, 0.45], [0.30, 0.95], [0.52, 1.45], [0.80, 1.95], [0.86, 2.45], [0.66, 2.86], [0.36, 2.86], [0.20, 2.58], [0.30, 2.30], [0.52, 2.32], [0.56, 2.52], [0.44, 2.62]); // 主藤＋捲鬚
      S(4.6, [0.24, 3.05], [0.18, 3.45], [0.32, 3.95], [0.62, 4.35], [0.82, 4.85]); S(4, [0.42, 3.25], [0.46, 3.65], [0.68, 4.00], [0.86, 4.20]);
      S(3.6, [0.62, 0.25], [0.56, 0.55]); S(3.6, [0.24, 1.70], [0.36, 1.86]); S(3.6, [0.66, 3.25], [0.80, 3.10]);
    });
    for (const [r, k] of [['f0', 0.62], ['f1', 0.70]]) reg(r, (w, h) => { x.strokeStyle = C.swirl; const c = [w * 0.46, h * (k + 0.16)]; motif.spiral && (x.lineWidth = 7, motif.spiral(x, c[0], c[1], w * 0.27, 1.5, 0.4, 1)); pen(x, [[w * 0.62, h * k - 10], [w * 0.40, h * (k + 0.03)], [w * 0.52, h * (k + 0.07)], [w * 0.78, h * (k + 0.13)], [w * 0.74, h * (k + 0.24)], [w * 0.30, h * (k + 0.28)]], 6); pen(x, [[w * 0.08, h * 0.80], [w * 0.2, h * 0.92], [w * 0.55, h * 0.97]], 5); });
  };
  const sashMat = toon({ name: 'skirt_sash', kind: 'silk', map: tex(ST, ST, (x) => { x.fillStyle = PAL.tealLight; x.fillRect(0, 0, ST, ST); sDraw(x, { vine: 'rgba(233,224,186,0.92)', swirl: 'rgba(226,218,170,0.85)' }); }), mask: tex(512, 512, (x) => { x.scale(0.5, 0.5); x.fillStyle = '#00ff00'; x.fillRect(0, 0, ST, ST); sDraw(x, { vine: 'rgb(110,255,0)', swirl: 'rgb(90,255,0)' }, true); }, false) });
  const sashOpt = (g, extra = {}) => ({ name: 'skirt_sash', color: (p, i) => (g.userData.back[i] ? [0.62, 0.74, 0.78] : [1, 1, 1]), shade: (p, i) => (g.userData.back[i] ? 0.86 : 1), ...extra });

  // 兩側垂紗：貼著外裙曲面垂掛 (v 沿長度前→後, u 上→下)
  {
    const D = table([[0, 38, 1.103, 1.080], [0.14, 54, 1.053, 1.017], [0.34, 76, 1.020, 0.972], [0.55, 98, 1.002, 0.953], [0.75, 121, 1.010, 0.962], [0.90, 140, 1.042, 1.002], [1, 154, 1.090, 1.062]]);
    const C = (u, v0) => { const v = v0 - 0.085 * Math.sin(6.2832 * v0), [th, a, b] = D(v), k = Math.sin(Math.PI * v); /* 兩端列距加密 */ return [th + (u - 0.5) * 6 * Math.cos(Math.PI * v) * -1, lerp(a, b, u), u, k]; };
    const capS = tab1([[38, 0.0046], [44, 0.0066], [50, 0.0098], [60, 0.0110], [140, 0.0095], [180, 0.0095]]); // 進腰封處：高於外裙、低於腰封，端頭不外露
    const tuckS = (p) => { const k = smooth(1.036, 1.068, p[1]); if (k <= 0) return p; const lim = lerp(0.0305, capS(Math.atan2(Math.abs(p[0]), p[2]) / RAD) - 0.011 * smooth(1.080, 1.094, p[1]), k); if (anat.bodySDF(p) <= lim) return p; const q = anat.project(p, lim, anat.bodySDF, 5).p; return [q[0], p[1], q[2]]; }; // 恆高於外裙一層，進腰封後才收到最裡面，端頭不外露
    const P = (th, y, u, k) => { const b = Math.sin(Math.PI * clamp(u, 0.0, 1)), f = 0.5 + 0.5 * Math.cos(6.2832 * (u * 2.6 + 0.12)); return tuckS(cone(th, y, lerp(0.0045, 0.0118, smooth(0, 0.35, k)) + (0.0055 * b + 0.0048 * f * b) * lerp(0.05, 1.15, smooth(0, 0.6, k)) + 0.004 * k * u, 1)); };
    const g = sheet(C, P, 10, 18, { flip: false, thickness: 0.0026, rims: 'lr', UV: (th, y, back, u, v) => sUV('sash', u, v) }); addPair(g, sashMat, (th, y, p) => wOuter(th, y, p), sashOpt(g));
  }
  // 腰帶：繞腰封一圈，背後與前結處收窄
  {
    const YS = [1.118, 1.137, 1.156], N = 52, ring = YS.map((y) => Array.from({ length: N }, (_, i) => anat.around(y, i / N * Math.PI * 2, 0.0112))), cr = (th) => { const d = Math.min(Math.abs(th - 180) / 26, 1), e = Math.min(Math.abs(th - 332) / 20, 1); return lerp(0.62, 1, smooth(0, 1, d)) * lerp(0.80, 1, smooth(0, 1, e)); };
    const C = (u, v) => [u * 360, v]; const P = (th, v) => { const i = Math.round(th / 360 * N) % N, h = (v - 0.5) * 2, y = 1.1372 - h * 0.0158 * cr(th) + 0.0012 * Math.sin(th * RAD * 3 + 1), t = clamp((y - YS[0]) / 0.038), a = ring[0][i], b = ring[1][i], c = ring[2][i], A = t < 0.5 ? a : b, B = t < 0.5 ? b : c, f = t < 0.5 ? t * 2 : t * 2 - 1, n = kit.lerpA(A.n, B.n, f), p = kit.lerpA(A.p, B.p, f), d = 0.0030 * Math.sqrt(Math.max(0, 1 - h * h)) + 0.0011 * Math.cos(h * 7.5 + Math.sin(th * RAD * 2) * 1.2); return [p[0] + n[0] * d, y, p[2] + n[2] * d]; };
    const g = sheet(C, P, N, 4, { closedU: true, thickness: 0.0022, back: false, UV: (th, v, back, u) => sUV('sash', v, Math.abs(((u * 3) % 2) - 1)) }); rig.add(g, sashMat, sashOpt(g, { skin: 'body' }));
  }

  // ───────────────────────── 10. 緞帶類 ─────────────────────────
  /** 緞帶布片：path 曲線、side(t) 寬度方向、w(t) 半寬、disp(x,t) 法向起伏、end(u) 各橫向位置的末端 t（斜裁尖角） */
  const ribbon = (path, side, w, { nu = 5, nv = 26, disp = () => 0, end = () => 1, uv, thickness = 0.0022, flip = false }) => {
    const c = kit.curve(path); const at = (u, v) => { const t = v * end(u), p = c(t), T = c.tangent(t), s = v3(side(t)); s.addScaledVector(T, -s.dot(T)).normalize(); const n = s.clone().cross(T).normalize(), x = u * 2 - 1; return p.addScaledVector(s, x * w(t)).addScaledVector(n, disp(x, t)).toArray(); };
    return sheet((u, v) => [u, v], at, nu, nv, { thickness, flip, UV: (u, v) => sUV(uv, u, v) });
  };
  // 蝴蝶結（+X 側環 + 鏡射）、中央結
  const obi = anat.bodyWeights([0, 1.128, -0.066]);
  {
    const loopPts = [[0.010, 1.134, -0.076], [0.030, 1.116, -0.092], [0.052, 1.090, -0.110], [0.070, 1.062, -0.119], [0.0745, 1.044, -0.113], [0.066, 1.040, -0.101], [0.050, 1.060, -0.090], [0.030, 1.090, -0.079], [0.010, 1.122, -0.071]];
    const loop = ribbon(loopPts, () => [0.80, 0.56, 0.20], (t) => { const m = 1 - Math.abs(t - 0.47) / 0.53; return lerp(0.0065, 0.0205, smooth(0, 0.80, m)); }, { nu: 5, nv: 22, uv: 'sash', thickness: 0.0026, disp: (x, t) => { const e = Math.abs(t - 0.47) / 0.53; return 0.0035 * (1 - x * x) * (1 - e * 0.4) + 0.0022 * Math.cos(x * 5.2 + 0.6) * smooth(0.1, 0.8, e); } });
    const ch = { L: rig.chain('L_skirt_bow', 'spine', [loopPts[0], [0.045, 1.082, -0.100], [0.076, 1.038, -0.112]], { stiffness: 0.42, damping: 0.22, gravity: 0.25, radius: 0.010, wind: 0.5 }), R: rig.chain('R_skirt_bow', 'spine', [loopPts[0], [0.045, 1.082, -0.100], [0.076, 1.038, -0.112]].map((p) => [-p[0], p[1], p[2]]), { stiffness: 0.42, damping: 0.22, gravity: 0.25, radius: 0.010, wind: 0.5 }) };
    addPair(loop, sashMat, (u, v, p) => { const t = clamp((1.13 - p[1]) / 0.095); return mixW(obi, chainW(ch.L, t), smooth(0.02, 0.35, t)); }, sashOpt(loop));
    // 中央結：上寬下窄的小布包，帶直向皺褶
    const kn = kit.tube([[0, 1.1520, -0.0665], [0, 1.1440, -0.0730], [0, 1.1320, -0.0755], [0, 1.1200, -0.0740], [0, 1.1125, -0.0690]], (t) => [lerp(0.0165, 0.0135, t) * (0.72 + 0.28 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05))), 0.0098], { segs: 7, radial: 16, up: [0, 0, -1], section: (a) => { const q = a * 6.2832, c = Math.cos(q), s = Math.sin(q), r = Math.pow(c ** 4 + s ** 4, -0.25) * (1 + 0.05 * Math.cos(q * 7)); return [c * r, s * r]; } });
    const U = kn.attributes.uv; for (let i = 0; i < U.count; i++) { const t = sUV('sash', (U.getX(i) * 2) % 1, U.getY(i) * 0.4); U.setXY(i, ...t); } rig.add(kn, sashMat, { skin: () => obi, name: 'skirt_sash' });
  }
  // 背後兩條長飄帶
  {
    for (const S of ['L', 'R']) { // 左右刻意不同步：右側較貼身，側面看有前後層次
      const k = S === 'L' ? 1 : 0, sg = k ? 1 : -1, zs = k ? 1 : 0.78;
      const pts = [[0.007, 1.120, -0.073], [0.015, 1.070, -0.092], [0.028, 1.000, -0.124], [0.044, 0.915, -0.164], [0.062, 0.825, -0.207], [0.079, 0.745, -0.246], [0.092, 0.675, -0.277], [0.100, 0.602, -0.302]].map(([x, y, z], i) => [x * sg, y, i > 1 ? lerp(-0.1, z, zs) : z]);
      const w = (t) => lerp(0.0095, 0.0200, smooth(0.0, 0.75, t)), end = (u) => lerp(1, 0.905, u);
      const g = ribbon(pts, (t) => [0.90 * sg, 0.12, lerp(0.20, 0.52, smooth(0.05, 0.6, t)) + 0.10 * Math.sin(t * 6 + k)], w, { nu: 4, nv: 18, uv: 'long', flip: !k, disp: (x, t) => sg * (0.0030 * Math.cos(x * 3.2 + 0.5) * (1 - 0.6 * t) + 0.0045 * t * Math.sin(t * 11 + k)), end });
      const cp = kit.curve(pts), ch = rig.chain(`${S}_skirt_ribbon`, 'spine', [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => cp(t)), { stiffness: 0.17, damping: 0.20, gravity: 0.7, radius: 0.012, wind: 0.6 });
      addOne(g, sashMat, (u, v, p) => mixW(obi, chainW(ch, v * end(u)), smooth(0.02, 0.16, v)), sashOpt(g));
    }
  }
  // 前方金結下兩條短飄帶：一半跟著前片、一半自己飄
  {
    const mk = (id, top, L, R, off, wTop, uv) => { // L/R 末端兩角 [x,y]
      const C = (u, v) => { const y = lerp(top[1], lerp(L[1], R[1], u), v), s = Math.pow(v, 0.85); return [lerp(lerp(top[0] - wTop, L[0], s), lerp(top[0] + wTop, R[0], s), u), y, u, v]; };
      const P = (x, y, u, v) => { const q = frontPt(x, y, off + 0.0014 * Math.cos((u * 2 - 1) * 4 + 0.5) * smooth(0, 0.3, v) + 0.0022 * v * Math.sin(v * 5 + u * 1.6) + 0.0045 * v * v); q[2] += 0.006 * smooth(0.6, 0, v); return q; };
      const g = sheet(C, P, 5, 11, { thickness: 0.002, UV: (x, y, back, u, v) => sUV(uv, u, v) }), yb = (L[1] + R[1]) / 2, xb = (L[0] + R[0]) / 2;
      const ch = id ? null : rig.chain('skirt_knotrib' + id, 'hips', [0, 1 / 3, 2 / 3, 1].map((t) => { const y = lerp(1.07, yb, t); return frontPt(lerp(top[0], xb, t), y, off); }), { stiffness: 0.22, damping: 0.16, gravity: 0.7, radius: 0.008, wind: 1 });
      addOne(g, sashMat, (x, y, p) => { const t = clamp((1.07 - y) / (1.07 - yb)), k = smooth(1.085, 1.05, y); const f = wFront(x, y, p); return mixW(anat.bodyWeights(p), ch ? mixW(f, chainW(ch, t), 0.34 * smooth(0, 0.8, t)) : f, k); }, sashOpt(g)); };
    mk(1, [-0.0365, 1.098], [-0.0600, 0.9140], [-0.0215, 0.8980], 0.0098, 0.0062, 'f1'); mk(0, [-0.0465, 1.098], [-0.0740, 0.9905], [-0.0440, 0.9820], 0.0172, 0.0080, 'f0');
  }
  // ───────────────────────── 11. 打坐：前片搭在盤起的小腿上，後擺沿蓮座扇形鋪開 ─────────────────────────
  // 盤坐時布料的落點取決於腿與座面，純物理會穿進腿裡或沉到座面下。這裡以腿的姿勢判斷「坐下」的程度，把各鏈由物理結果平滑過渡到設計好的垂墜路徑（仍保留少許擺動）。
  await rest();
  rig.live(() => {
    const chains = Object.fromEntries(rig.allChains.filter((c) => /skirt_(outer|front|ribbon|knotrib)/.test(c.name)).map((c) => [c.name, c]));
    const walk = (path, lens) => { const c = kit.curve(path), N = 160, P = Array.from({ length: N + 1 }, (_, i) => c(i / N)), o = [P[0].clone()]; let i = 0; for (const l of lens) { const a = o[o.length - 1]; while (i < N && P[i + 1].distanceTo(a) < l) i++; const b = i < N ? P[i + 1] : P[N], d = b.clone().sub(a).setLength(l); o.push(a.clone().add(d)); } return o; }; // 沿路徑等弧長取關節
    // 後擺側影 (離中心半徑, 高)：腰 → 座面 → 沿花瓣內側上揚 → 越過瓣尖垂下
    const PROF = [[0.255, 0.026], [0.335, 0.026], [0.405, 0.028], [0.470, 0.040], [0.530, 0.064], [0.600, 0.098], [0.650, 0.098], [0.710, 0.064], [0.780, 0.030]], HIP = [0, -0.775, -0.020];
    const target = {}, lensOf = (c) => c.points.slice(1).map((p, i) => p.distanceTo(c.points[i]));
    for (const [S, s] of [['L', 1], ['R', -1]]) {
      const fan = [58, 43, 29, 16, 4.5]; // 與正後方的夾角
      outer[S].forEach((c, i) => { const p = c.points[0], a = [p.x, p.y + HIP[1], p.z + HIP[2]], r0 = Math.hypot(a[0], a[2]), a0 = Math.abs(Math.atan2(a[0] * s, -a[2]) / RAD), k = 1 - i / 4, A = fan[i], P = [a];
        for (const [r, y] of [[lerp(0.128, 0.140, k), lerp(0.215, 0.252, k)], [lerp(0.178, 0.198, k), lerp(0.110, 0.190, k)], [lerp(0.222, 0.242, k), lerp(0.045, 0.092, k)], ...PROF.slice(k > 0.6 ? 1 : 0)]) { if (r < r0 + 0.012) continue; const t = lerp(a0, A, smooth(0.09, lerp(0.22, 0.27, k), r)) * RAD; P.push([Math.sin(t) * r * s, y + 0.004 * i, -Math.cos(t) * r]); }
        target[c.name] = walk(P, lensOf(c)); });
      const c = chains[`${S}_skirt_ribbon`], p = c.points[0], A = s > 0 ? 15 : -10; target[c.name] = walk([[p.x, p.y + HIP[1], p.z + HIP[2]], [0.022 * s, 0.290, -0.135], [0.040 * s, 0.180, -0.195], ...PROF.map(([r, y]) => [Math.sin(A * RAD) * r, y + 0.030, -Math.cos(A * RAD) * r])], lensOf(c));
    }
    front.forEach((c) => { const p = c.points[0], z = p.z + HIP[2], q = z - 0.095; target[c.name] = walk([[p.x, p.y + HIP[1], z], [p.x * 1.05, 0.247, 0.135 + q * 0.6], [p.x * 1.12, 0.226, 0.180], [p.x * 1.18, 0.190, 0.236], [p.x * 1.2, 0.125, 0.274], [p.x * 1.2, 0.030, 0.300], [p.x * 1.2, -0.08, 0.310]], lensOf(c)); });
    const kr = chains.skirt_knotrib0, groups = [[...outer.L, ...outer.R.slice().reverse()].map((c) => c.name), front.map((c) => c.name), ['L_skirt_ribbon'], ['R_skirt_ribbon']], Y0 = new V3(), T0 = new V3(), M4 = new GX.Matrix4();
    const frame = (A, j, a, b, out) => { const y = Y0.copy(A[j + 1]).sub(A[j]).normalize(), x = a === b ? T0.set(1, 0, 0) : T0.copy(b[j]).add(b[j + 1]).sub(a[j]).sub(a[j + 1]); x.addScaledVector(y, -x.dot(y)).normalize(); return out.setFromRotationMatrix(M4.makeBasis(x, y, new V3().crossVectors(x, y))); };
    const items = groups.flatMap((g) => g.map((n, i) => { const c = chains[n], a = g[Math.max(0, i - 1)], b = g[Math.min(g.length - 1, i + 1)]; return { n, a, b, len: lensOf(c), T: target[n], P: target[n].map((p) => p.clone()), parent: rig.map[c.parent], bones: c.bones.map((x) => rig.map[x]), q: c.bones.map(() => new GX.Quaternion()), t: c.bones.map(() => new GX.Quaternion()), inv: c.bones.map((_, j) => frame(c.points, j, chains[a].points, chains[b].points, new GX.Quaternion()).invert()), wave: rig.map[c.bones[0]].userData.index * 0.7, lap: /front/.test(n) }; })), pos = Object.fromEntries(items.map((c) => [c.n, c.P]));
    items.push({ n: kr.name, parent: rig.map[kr.parent], bones: kr.bones.map((x) => rig.map[x]), q: kr.bones.map((_, j) => items.find((c) => c.n === front[0].name).q[Math.min(3, j >> 1)]) }); // 短飄帶伏在前片上
    // 腿的膠囊（含襪厚與布的餘裕）：[骨, 靜止端點 a, b, 半徑]
    const legs = ['L_', 'R_'].flatMap((S) => { const m = S === 'L_' ? 1 : -1; return [[S + 'thigh', [0.068, 0.87, 0], [0.069, 0.56, -0.010], 0.066], [S + 'calf', [0.069, 0.55, -0.012], [0.064, 0.13, -0.034], 0.050], [S + 'foot', [0.063, 0.10, -0.03], [0.063, 0.04, 0.05], 0.040]].map(([b, p, q, r]) => ({ b: rig.map[b], a: new V3(p[0] * m, p[1], p[2]).sub(rig.rest[b]), c: new V3(q[0] * m, q[1], q[2]).sub(rig.rest[b]), r, A: new V3(), D: new V3() })); });
    const Y = new V3(), hip = new V3(), H = new V3(...HIP).add(rig.rest0?.hips || rig.rest.hips), v = new V3(), w = new V3(), inv = new GX.Matrix4(), qR = new GX.Quaternion(), qI = new GX.Quaternion(), qP = new GX.Quaternion(), qW = new GX.Quaternion(), qT = new GX.Quaternion(), qS = new GX.Quaternion(), X = new V3(1, 0, 0); let k = 0, tm = 0, was = false;
    const clear = (p, lap, up) => { for (const g of legs) { v.copy(p).sub(g.A); const t = clamp(v.dot(g.D) / g.D.lengthSq()); w.copy(v).addScaledVector(g.D, -t); const d = w.length(), r = g.r + (lap ? 0.022 : 0.010); if (d >= r) continue; w.y = Math.max(w.y, 0) + 0.004; if (lap) { w.y += up; w.z = Math.max(w.z, 0); } w.normalize(); const b = v.copy(p).sub(g.A).addScaledVector(g.D, -t).dot(w); p.addScaledVector(w, -b + Math.sqrt(Math.max(0, r * r - d * d + b * b))); } }; // 只往上／往前推，布一定落在腿的上面
    const hipUp = () => { const m = rig.map.hips.matrixWorld.elements; return m[5] / (Math.hypot(m[4], m[5], m[6]) || 1); }; // 上身直立才是坐著；伏在地上時腿也是平的，不能當成打坐
    return (dt) => {
      rig.root.getWorldQuaternion(qR); qI.copy(qR).invert(); let down = -1; for (const b of ['L_thigh', 'R_thigh']) { Y.set(0, -1, 0).applyQuaternion(rig.map[b].getWorldQuaternion(qW)).applyQuaternion(qI); down = b[0] === 'L' ? Y.y : Math.min(down, Y.y); } // 兩腿都放平才算坐下
      const want = smooth(-0.62, -0.12, down) * smooth(0.60, 0.35, rig.map.hips.position.y) * smooth(0.45, 0.80, hipUp()); tm += dt; k += (want - k) * (1 - Math.exp(-dt * 7)); if (k < 0.004) { was = false; return; } const e = k * k * (3 - 2 * k) * 0.95;
      inv.copy(rig.root.matrixWorld).invert(); hip.setFromMatrixPosition(rig.map.hips.matrixWorld).applyMatrix4(inv).sub(H); for (const g of legs) { M4.multiplyMatrices(inv, g.b.matrixWorld); g.A.copy(g.a).applyMatrix4(M4); g.D.copy(g.c).applyMatrix4(M4).sub(g.A); }
      for (const c of items) { if (!c.T) continue; const P = c.P; for (let j = 0; j < P.length; j++) { P[j].copy(c.T[j]); const f = 1 - j / (P.length - 1); P[j].addScaledVector(hip, c.lap ? 1 : f); }
        if (!/ribbon/.test(c.n)) for (let it = 0; it < 4; it++) for (let j = 1; j < P.length; j++) { clear(P[j], c.lap, 0.03); v.copy(P[j - 1]).lerp(P[j], 0.5); Y.copy(v); clear(Y, c.lap, 0.03); P[j].addScaledVector(Y.sub(v.copy(P[j - 1]).lerp(P[j], 0.5)), 1.2); P[j].sub(P[j - 1]).setLength(c.len[j - 1]).add(P[j - 1]); } }
      for (const c of items) if (c.T) for (let j = 0; j < c.q.length; j++) { frame(c.P, j, pos[c.a], pos[c.b], c.t[j]).multiply(c.inv[j]); if (was) c.q[j].rotateTowards(c.t[j], 8 * dt); else c.q[j].copy(c.t[j]); } // 腿掃過布面時落點會突然換邊，限制轉速讓布順過去
      for (const c of items) { c.parent.getWorldQuaternion(qP); for (let j = 0; j < c.bones.length; j++) { const b = c.bones[j]; qW.copy(qP).multiply(b.quaternion); qT.copy(qR); if (!c.lap && c.T) qT.multiply(qS.setFromAxisAngle(X, 0.016 * j * Math.sin(tm * 0.9 - j * 0.6 + c.wave))); qT.multiply(c.q[j]); qW.slerp(qT, e); if (c.lap || !c.T) { const o = (c.o ||= [])[j] ||= new GX.Quaternion(); qT.copy(qI).multiply(qW); if (was) o.rotateTowards(qT, 11 * dt); else o.copy(qT); qW.copy(qR).multiply(o); } b.quaternion.copy(qP.invert()).multiply(qW); qP.copy(qW); } } // 物理與落點方向相反時內插會換邊，同樣限制轉速
      was = true;
    };
  });
  return { chains: { outer: [...outer.L, ...outer.R].map((c) => c.name), front: front.map((c) => c.name) }, cone, frontPt };
}
