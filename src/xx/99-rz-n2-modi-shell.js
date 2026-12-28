// 99-rz-n2-modi-shell.js — 地底樓層的三種殼：由廳與通道的定義長出地、牆、頂，不必一面一面擺。
//   floor.shell = { kind: 'stone' 黑石砌 | 'rock' 活岩 | 'iron' 黑鐵漆, …選項 }；選項見各函數。shell 省略 = 自己在 build 裡做
//   共用：MD.shell.trace(cv, 步長) 牆腳線、MD.shell.vault(cv) 頂高、MD.shell.gate(b, lod, w, h) 樣式簡單的閘門（門片可換）
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit, R = XX && XX.rsite; if (!MD) return;
const M = K.M, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const SH = MD.shell = {};

// ================= 牆腳線：離壁距離為零的那一圈，照弧長重新取點 =================
// → [{ p: [{ x, z, nx, nz 朝廳內, h 地高, w 牆高, u 弧長 }], closed, len }]，世界座標
SH.trace = function (cv, step) {
  const s = .8, x0 = cv.x0 - 1, z0 = cv.z0 - 1, nx = Math.ceil((cv.x1 - x0 + 1) / s) + 1, nz = Math.ceil((cv.z1 - z0 + 1) / s) + 1, D = new Float32Array(nx * nz); step = step || 1.2;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) D[j * nx + i] = cv.at(x0 + i * s, z0 + j * s).d;
  const next = new Map(), pt = new Map(), key = (i, j, v) => (j * nx + i) * 2 + v, C = [[0, 0], [1, 0], [1, 1], [0, 1]], E = [[0, 0, 0], [1, 0, 1], [0, 1, 0], [0, 0, 1]];
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const d = C.map(c => D[(j + c[1]) * nx + i + c[0]]), X = []; if ((d[0] < 0) === (d[1] < 0) && (d[1] < 0) === (d[2] < 0) && (d[2] < 0) === (d[3] < 0)) continue;
    for (let k = 0; k < 4; k++) { const a = d[k], b = d[(k + 1) & 3]; if (a < 0 === b < 0) continue; const t = a / (a - b), p = C[k], q = C[(k + 1) & 3], id = key(i + E[k][0], j + E[k][1], E[k][2]); if (!pt.has(id)) pt.set(id, [x0 + (i + lerp(p[0], q[0], t)) * s, z0 + (j + lerp(p[1], q[1], t)) * s]); X.push([a < 0, id]); }
    for (let k = 0; k < X.length; k++) if (X[k][0]) next.set(X[k][1], X[(k + 1) % X.length][1]);
  }
  const out = [];
  while (next.size) {
    const a = next.keys().next().value, L = [pt.get(a)]; let c = next.get(a); next.delete(a); while (c !== undefined && c !== a) { L.push(pt.get(c)); const n = next.get(c); next.delete(c); c = n; } if (L.length < 6) continue; L.push(L[0]);
    const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + hyp(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const len = S[S.length - 1], n = Math.max(6, Math.round(len / step)), p = [];
    for (let i = 0, k = 0; i <= n; i++) { const t = len * i / n; while (k < L.length - 2 && S[k + 1] < t) k++; const f = (t - S[k]) / (S[k + 1] - S[k] || 1); let x = lerp(L[k][0], L[k + 1][0], f), z = lerp(L[k][1], L[k + 1][1], f), gx = 0, gz = 0;
      for (let it = 0; it < 2; it++) { const e = .25, d = cv.at(x, z).d; gx = (cv.at(x + e, z).d - cv.at(x - e, z).d) / (2 * e); gz = (cv.at(x, z + e).d - cv.at(x, z - e).d) / (2 * e); const l = hyp(gx, gz) || 1; gx /= l; gz /= l; x -= gx * clamp(d / Math.max(l, .4), -.6, .6); z -= gz * clamp(d / Math.max(l, .4), -.6, .6); }
      const q = cv.at(x - gx * .5, z - gz * .5); p.push({ x, z, nx: -gx, nz: -gz, h: q.h, w: q.w, u: t }); }
    p[n].x = p[0].x; p[n].z = p[0].z; p[n].nx = p[0].nx; p[n].nz = p[0].nz; p[n].h = p[0].h; p[n].w = p[0].w; out.push({ p, len, closed: true });
  }
  return out;
};
SH.vault = (cv, rb) => (x, z) => { const q = cv.at(x, z), b = Math.min(rb || 7, Math.max(q.H - q.w, 1.2) * 1.8), t = clamp(-q.d / b, 0, 1); return (q.hc == null ? q.h : q.hc) + q.w + Math.max(q.H - q.w, 0) * Math.sqrt(1 - (1 - t) * (1 - t)); };

// ================= 砌成的殼（黑石、黑鐵漆共用） =================
// { wall, trim, floor, ceil 色；mWall, mTrim, mFloor, mCeil 材質；pier 壁柱間距（0 = 不要）, pierW, rib 頂肋, plinth 踢腳高, cornice 簷線, dome 起拱半徑,
//   floorOf(x, z, h) → { m, c, aux } 換地面材質；null = 這裡沒有地（水池，自己蓋）；fine 有 floorOf 時的格子大小（預設 2 或 1）；wallOf(p) → { m, c } 或 null = 這一段不砌牆 }  座標以樓層中心為原點
const LOOK = {
  stone: { wall: [.43, .43, .50], trim: [.56, .55, .63], floor: [.38, .38, .45], ceil: [.36, .36, .43], mWall: M.ASHLAR, mTrim: M.STONE, mFloor: M.FLAG, mCeil: M.ASHLAR, pier: 5.2, pierW: .95, rib: true, plinth: .7, cornice: true },
  iron: { wall: [.46, .50, .54], trim: [.66, .56, .54], floor: [.27, .25, .28], ceil: [.42, .36, .40], mWall: M.LACQ, mTrim: M.IRON, mFloor: M.FLAG, mCeil: M.PLANK, pier: 4.2, pierW: .7, rib: true, plinth: .5, cornice: true }
};
function masonry(o, spec, base) {
  const q = Object.assign({}, LOOK[base], spec), cv = o.cv, s = o.slot, V = SH.vault(cv, q.dome), OX = s.x, OY = s.y, OZ = s.z, loops = o.walls = SH.trace(cv, 1.2);
  // 一段牆：由下而上的斷面掃過牆腳線。[凸出, 高（0…1 的部分用牆高算）, 材質 0 踢腳 1 牆 2 簷線]
  const prof = (lod, T) => lod === 2 ? [[0, -1.4], [0, T + .4, 1]] : lod === 3 ? [[.12, -1.4], [.12, T + .4, 1]] : [[.36, -1.4], [.36, q.plinth - .1, 0], [.24, q.plinth, 0], [0, q.plinth, 0], [0, T - 1.05, 1]].concat(q.cornice ? [[.16, T - .98, 2], [.16, T - .62, 2], [.36, T - .46, 2], [.36, T + .4, 2]] : [[0, T + .4, 1]]);
  const MT = [[q.mTrim, q.trim, .82], [q.mWall, q.wall, 1], [q.mTrim, q.trim, 1]];
  for (const lp of loops) { const P = lp.p, N = P.length - 1, per = 12; for (let a = 0; a < N; a += per) { const b1 = Math.min(N, a + per), mid = P[(a + b1) >> 1];
    o.add({ x: mid.x - OX, z: mid.z - OZ, r: 9, fn(b, lod) {
      const st = lod === 2 ? 2 : 1;
      for (let i = a; i < b1; i += st) { const A = P[i], B = P[Math.min(i + st, b1)], w = q.wallOf ? q.wallOf({ x: A.x - OX, z: A.z - OZ, nx: A.nx, nz: A.nz, u: A.u }) : undefined; if (w === null) continue; const pa = prof(lod, A.w), pb = prof(lod, B.w);
        for (let k = 1; k < pa.length; k++) { const m = MT[pa[k][2]], y0 = pa[k - 1][1], y1 = pa[k][1]; b.mat(w && w.m != null && pa[k][2] === 1 ? w.m : m[0], w && w.c && pa[k][2] === 1 ? w.c : m[1], m[2]).aux(w && w.aux || 0); b.seed(17);
          const c = (p, f, h) => [p.x - OX + p.nx * f, p.h - OY + h, p.z - OZ + p.nz * f], v = [c(B, pb[k - 1][0], pb[k - 1][1]), c(A, pa[k - 1][0], y0), c(A, pa[k][0], y1), c(B, pb[k][0], pb[k][1])];
          const g = h => clamp(.46 + .5 * Math.max(0, h) / 2.4, .4, 1) * clamp(1.25 - .5 * h / Math.max(A.w, 5), .7, 1), nx = (A.nx + B.nx) / 2, nz = (A.nz + B.nz) / 2; let ex = v[1][0] - v[0][0], ez = v[1][2] - v[0][2]; const flip = ex * 0 + (-(ez) * nx + ex * nz) > 0;   // 面朝廳內
          const u0 = Math.floor(A.u / 24) * 24; if (flip) b.face(v[0], v[1], v[2], v[3], u0 - B.u, y0, 0, g(y0), g(y1)); else b.face(v[1], v[0], v[3], v[2], A.u - u0, y0, 0, g(y0), g(y1)); } }
      if (q.pier) { const n = Math.max(3, Math.round(lp.len / q.pier)); for (let k = 0; k < n; k++) { const u = (k + .5) * lp.len / n, i = Math.floor(u / lp.len * N); if (i < a || i >= b1) continue; const A = P[i], bb = P[i + 1], f = u / lp.len * N - i, x = lerp(A.x, bb.x, f) - OX, z = lerp(A.z, bb.z, f) - OZ, w = q.wallOf ? q.wallOf({ x, z, nx: A.nx, nz: A.nz, u, pier: true }) : undefined; if (w === null || w && w.pier === false) continue;
        const h = A.h - OY, T = A.w, W = q.pierW; b.push(x, h, z, Math.atan2(A.nx, A.nz)); if (lod === 3) b.box(0, -1, .18, W + .16, T + 1.4, .62, { skip: 12 }); else { b.mat(q.mTrim, q.trim, .95); if (lod < 2) { b.box(0, -1, .22, W + .3, 1 + q.plinth + .16, .86, { ch: .05, skip: 4, a0: .5 }); b.mat(q.mWall, q.wall, 1.12); b.box(0, q.plinth + .16, .18, W, T - q.plinth - 1.0, .58, { ch: .06, skip: 12, a0: .62 }); b.mat(q.mTrim, q.trim); b.tbox(0, T - .84, .22, W, .66, W + .42, 1.05, .5, { skip: 12 }); b.box(0, T - .36, .22, W + .42, .7, 1.05, { ch: .04, skip: 8 }); } else b.box(0, -1, .18, W, T + 1.3, .6, { skip: 13, a0: .6 }); }
        b.pop();
        if (q.rib && lod < 2) { b.mat(q.mTrim, q.trim, .82); let px = x, pz = z, py = h + T; for (let r = 1.1; r <= 9.9; r += 1.1) { const X = x + A.nx * r, Z = z + A.nz * r, d = cv.at(X + OX, Z + OZ).d; if (d > -r * .82 && r > 2) break; const y = V(X + OX, Z + OZ) - OY - .06; b.beam([px, py, pz], [X, y, Z], .42, .42, { ao: .8 }); px = X; pz = Z; py = y; } } } }
    } }); } }
  // 地與頂
  const T = 16, tile = (ti, tj, top) => {
    const f = top ? (x, z) => V(x, z) - OY : (x, z) => cv.at(x, z).h - OY, C = (x, z) => cv.at(x, z).d;
    o.add({ x: (ti + .5) * T - OX, z: (tj + .5) * T - OZ, r: 12, noSh: top, fn(b, lod) {
      const vert = (x, z, h) => { const e = .3, hx = (f(x + e, z) - f(x - e, z)) / (2 * e), hz = (f(x, z + e) - f(x, z - e)) / (2 * e), l = hyp(hx, 1, hz), k = top ? -1 : 1, d = C(x, z), ao = top ? clamp(.62 - d * .05, .5, .9) : clamp(.5 - d * .22, .42, 1), t = hyp(1, hx); return b.V(x - OX, h, z - OZ, -hx / l * k, k / l, -hz / l * k, 1 / t, hx / t, 0, x - OX, top ? z - OZ : OZ - z, ao); };
      const quad = (x, z, w, H) => { const m = !top && q.floorOf ? q.floorOf(x + w / 2 - OX, z + w / 2 - OZ, H[0]) : undefined; if (m === null) return; b.mat(m && m.m != null ? m.m : top ? q.mCeil : q.mFloor, m && m.c || (top ? q.ceil : q.floor)).aux(m && m.aux || 0); b.seed(23); const A = vert(x, z, H[0]), B = vert(x + w, z, H[1]), Cc = vert(x + w, z + w, H[2]), D = vert(x, z + w, H[3]); if (top) b.Q(A, B, Cc, D); else b.Q(D, Cc, B, A); };
      // 整塊平就 2 公尺一格，有一點起伏就整塊 1 公尺一格：同一塊裡大小一致，格與格之間才不會裂出黑線
      const tol = top ? .10 : .03; let g = 2; if (lod !== 2) for (let i = 0; i <= T && g === 2; i++) for (let j = 0; j <= T; j++) { const x = ti * T + i, z = tj * T + j; if (C(x, z) < 1.6 && Math.abs(f(x, z) - (f(x - 1, z) + f(x + 1, z) + f(x, z - 1) + f(x, z + 1)) / 4) > tol / 3) { g = 1; break; } } if (!top && q.floorOf && q.fine) g = q.fine;
      for (let i = 0; i < T; i += g) for (let j = 0; j < T; j += g) { const x = ti * T + i, z = tj * T + j; if (C(x + g / 2, z + g / 2) > .75 + g * .8) continue; quad(x, z, g, [f(x, z), f(x + g, z), f(x + g, z + g), f(x, z + g)]); }
    } });
  };
  for (let tj = Math.floor((cv.z0 - 1) / T); tj * T < cv.z1 + 1; tj++) for (let ti = Math.floor((cv.x0 - 1) / T); ti * T < cv.x1 + 1; ti++) { let hit = false; for (let a = 0; a <= 8 && !hit; a++) for (let c = 0; c <= 8 && !hit; c++) hit = cv.at((ti + a / 8) * T, (tj + c / 8) * T).d < 1.5; if (hit) { tile(ti, tj, false); if (q.top !== false) tile(ti, tj, true); } }
}
SH.stone = (o, spec) => masonry(o, spec, 'stone');
SH.iron = (o, spec) => masonry(o, spec, 'iron');
// 活岩：石灰岩的天然洞。壁上有一層一層的岩層、往下淌的流石，頂是不平的穹，牆腳有一圈碎坡；地面是濕的石頭。畫面與碰撞是同一份網格。
// spec：wall 岩色, ground 地色, cell 網格（預設 .8；越小越細）, bump 起伏（公尺）, strata 岩層凸出, flow 流石, drip { stal 鐘乳密度, mite 石筍密度, col 石柱數, clear(x, z) → true 不長石筍 }, floorMat, floorAux, seed
// 蓋完之後 o.ceil(x, z) 給頂高（樓層座標），o.wallAt(x, z, y, 方向) 從廳裡往外找到真的壁面
SH.rock = function (o, spec) {
  const q = Object.assign({ wall: [.50, .47, .455], ground: [.64, .62, .59], cell: .8, bump: 1, strata: .42, flow: .75, floorMat: M.ROCK, floorAux: 5, aux: 4, solidH: 8.5, seed: 60 }, spec), c = o.cv, s = o.slot, n3 = R.n3, X0 = s.x, Y0 = s.y, Z0 = s.z, vn = (x, z) => n3(x, 0, z) + .5;
  let y0 = 1e9, y1 = -1e9; const see = (h, H) => { y0 = Math.min(y0, h); y1 = Math.max(y1, h + H); }; for (const a of c.spec.halls || []) see(a.h, a.H); for (const b of c.spec.ways || []) for (const p of b.p) see(p[2], b.H); y0 -= 1.6; y1 += 1.8; const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const f = o.rockAt = (x, y, z, k) => {
    x -= X0; z -= Z0; const h = k.hc == null ? k.h : k.hc, yy = y - h, Rb = Math.min(5, k.H * .5), a = Math.max(k.d + Rb, 0) / Rb, up = yy - k.w, dome = Math.max(k.H - k.w, .5), b = Math.max(up, 0) / dome, r = a > 0 || b > 0 ? (hyp(a, b) - 1) * Math.min(Rb, dome) : -Math.min(Rb, dome);
    const foot = k.h - y + .05 * n3(x * .9, 0, z * .9) + .55 * sm(-1.15, .5, k.d) * (.7 + .6 * n3(x * .5 + 7, 0, z * .5)); if (r < -3.2) return foot;      // 離壁遠：只有地
    const low = 1 - .72 * sm(2.4, .4, yy), n = n3(x * .21, y * .24, z * .21) * 1.7 + n3(x * .62 + 9, y * .70, z * .62) * .75;
    const L = y * .52 + n3(x * .05, 0, z * .05) * 4 + n3(x * .4, y * .1, z * .4) * .35, l = L - Math.floor(L), ledge = (l < .78 ? l / .78 : (1 - l) / .22) - .5, side = 1 - .75 * sm(.3, .9, b);      // 岩層：慢慢凸出來，再一下收回去
    const m = sm(.02, .22, n3(x * .075 + 40, y * .02, z * .075)), fl = m > 0 ? (.5 - Math.abs(n3(x * .85, y * .07, z * .85)) * 3.2) * m : 0;      // 流石：幾片地方，直的褶
    const G = clamp(k.H / 9, 1, 1.9); return Math.max(r + (n * q.bump * G - ledge * q.strata * G * (1 - m * .8) * side + fl * q.flow * G * side) * low, foot);
  };
  const W = q.wall, G = q.ground, col = (x, z) => { if (x < c.x0 - 2 || x > c.x1 + 2 || z < c.z0 - 2 || z > c.z1 + 2) return null; const k = c.at(x, z); return k.d > 3.6 ? null : k; };
  R.skin({ name: 'cavern', cell: q.cell, x0: c.x0 - 2, x1: c.x1 + 2, z0: c.z0 - 2, z1: c.z1 + 2, y0, y1, noSh: true, lamps: s.lamps, seed: q.seed, aux: q.aux, noSolid: (x, y, z) => { const k = c.at(x, z); return y - k.h > q.solidH; }, floorMat: q.floorMat, floorAux: q.floorAux, col, f, clip: q.clip,
    tint: (x, y, z, nx, ny, nz, k) => { x -= X0; z -= Z0; const h = k ? y - k.h : 3, d = k ? k.d : 0, up = ny > .5 && h < 1.4 ? sm(.5, .85, ny) : 0, big = n3(x * .10, y * .10, z * .10), L = y * .62 + n3(x * .07, 0, z * .07) * 3, band = Math.sin(L * 6.283) * .5 + Math.sin(L * 17 + big * 6) * .3, m = sm(.02, .22, n3(x * .075 + 40, y * .02, z * .075)), rust = sm(.10, .3, n3(x * .16 + 90, y * .05, z * .16)) * .5;
      let r = W[0] * (1 + .13 * band + .5 * big), g = W[1] * (1 + .13 * band + .46 * big), b = W[2] * (1 + .11 * band + .42 * big); r = lerp(r, .74, m * .55); g = lerp(g, .68, m * .55); b = lerp(b, .58, m * .55); r *= 1 + rust * .30; b *= 1 - rust * .30;      // 流石偏乳黃，鐵鏽的水痕偏赭
      const ft = 1 - .42 * sm(1.1, .15, h) * (1 - up); r *= ft; g *= ft; b *= ft; const e = 1 - .30 * sm(-1.6, -.1, d), t = (1 + .36 * big) * e; return [lerp(r, G[0] * t, up), lerp(g, G[1] * t, up), lerp(b, G[2] * t, up)]; },      // 牆腳壓暗、地面淺：地的邊緣一眼看得出來
    ao: (x, y, z, nx, ny, nz, k) => { if (!k) return .5; x -= X0; z -= Z0; const e = sm(.3, -2.6, k.d), h = y - k.h, w = n3(x * .5, y * .5, z * .5) + n3(x * 1.3, y * 1.3, z * 1.3) * .5; return clamp(ny > .5 && h < 1.4 ? .50 + .5 * e : (.62 + .22 * sm(0, 3, h)) * (1 + .75 * w) * (ny < -.4 ? .8 : 1), .14, 1); } });
  // 頂與壁：沿著一條線找第一塊石頭
  o.ceil = (x, z) => { const k = Object.assign({}, c.at(x + X0, z + Z0)); if (k.d > -.2) return null; let y = k.h + 2, st = .5; for (; y < y1 + 2 && f(x + X0, y, z + Z0, k) < 0; y += st); for (let i = 0; i < 4; i++) { st /= 2; y += f(x + X0, y, z + Z0, k) < 0 ? st : -st; } return y - Y0; };
  o.wallAt = (x, z, y, a) => { const sx = Math.sin(a), sz = Math.cos(a), Y = y + Y0; let t = 0, st = .4; const g = t => { const X = x + sx * t + X0, Z = z + sz * t + Z0; return f(X, Y, Z, c.at(X, Z)) < 0; }; for (; t < 40 && g(t); t += st); for (let i = 0; i < 4; i++) { st /= 2; t += g(t) ? st : -st; } return [x + sx * t, z + sz * t, t]; };
  if (q.drip !== false) drips(o, q, vn);
};
// 鐘乳石、石筍、連到頂的石柱：成群，大小差很多；石柱有碰撞、擋路也擋光
function drips(o, q, vn) {
  const D = Object.assign({ stal: 1, mite: 1, col: 0, clear: null }, q.drip), rnd = o.rng((q.seed || 60) * .0137 % 1), c = o.cv, s = o.slot, tone = k => [.66 * k, .61 * k, .53 * k], A = []; let x0 = c.x0 - s.x, x1 = c.x1 - s.x, z0 = c.z0 - s.z, z1 = c.z1 - s.z;
  const cone = (b, lod, x, y, z, h, r, up, k, sd) => { const n = lod === 2 ? 4 : lod ? 5 : 7, w = 1 + .25 * Math.sin(sd * 40), P = up ? [[r * 1.5, -.25], [r * 1.02, h * .10], [r * .72 * w, h * .42], [r * .40, h * .76], [r * .12, h]] : [[r * .06, -h], [r * .30, -h * .72], [r * .58 * w, -h * .36], [r * .95, -h * .10], [r * 1.7, .35]]; b.mat(M.ROCK, tone(k), 1).aux(3); b.seed(sd); if (lod === 2) P.splice(3, 1); b.lathe(x, y, z, P, n, j => up ? .55 + .1 * j : .95 - .12 * j, .8 + .35 * (sd * 7 % 1)); };
  // 頂上的：先挑群的中心，中間長、邊上短
  const nS = Math.round((x1 - x0) * (z1 - z0) * .030 * D.stal); for (let i = 0; i < nS; i++) { const X = lerp(x0, x1, rnd()), Z = lerp(z0, z1, rnd()); if (!o.inside(X, Z, .5)) continue; const n = 3 + (rnd() * 6 | 0), L = [], big = .5 + rnd() * rnd() * 1.6; for (let j = 0; j < n; j++) { const a = rnd() * 6.283, d = j ? .4 + rnd() * 1.7 : 0, x = X + Math.sin(a) * d, z = Z + Math.cos(a) * d; if (!o.inside(x, z, .1)) continue; const y = o.ceil(x, z); if (y == null) continue; const gap = y - o.h(x, z), h = Math.min((j ? .35 + rnd() * .8 : 1.1 + rnd() * .9) * big * Math.max(1, gap / 7.5), gap - 3.6); if (h > .25) L.push([x, y, z, h, .07 + h * .10 + rnd() * .04, .8 + rnd() * .35, rnd()]); }
    if (L.length) o.add({ x: X, z: Z, r: 2.5, noSh: true, solid: false, fn(b, lod) { if (lod === 3) return; for (const p of lod === 2 ? L.filter((_, i) => !(i & 1) || L.length < 4) : L) cone(b, lod, p[0], p[1], p[2], p[3], p[4], false, p[5], p[6]); } }); }
  // 石筍：貼著牆長，留出走道
  const nM = Math.round((x1 - x0) * (z1 - z0) * .022 * D.mite); for (let i = 0; i < nM; i++) { const X = lerp(x0, x1, rnd()), Z = lerp(z0, z1, rnd()), d = o.d(X, Z); if (d > -.25 || d < -2.1 || D.clear && D.clear(X, Z)) continue; const n = 1 + (rnd() * 4 | 0), L = [], big = .5 + rnd() * rnd() * 2.4; for (let j = 0; j < n; j++) { const a = rnd() * 6.283, e = j ? .3 + rnd() * .8 : 0, x = X + Math.sin(a) * e, z = Z + Math.cos(a) * e, k = o.d(x, z); if (k > .3 || k < -2.4) continue; const h = (j ? .25 + rnd() * .4 : .6 + rnd() * .7) * big; L.push([x, o.h(x, z) + .5 * Math.max(0, k + 1.15), z, h, .11 + h * .16, .85 + rnd() * .3, rnd()]); }
    if (L.length) { o.add({ x: X, z: Z, r: 2, fn(b, lod) { for (const p of L) if (lod === 3) { if (p[3] > .7) b.box(p[0], p[1] - .2, p[2], p[4] * 1.3, p[3] * .8, p[4] * 1.3, { skip: 4 }); } else cone(b, lod, p[0], p[1], p[2], p[3], p[4], true, p[5], p[6]); } }); if (L[0][3] > .7) o.block(L[0][0], L[0][2], L[0][4]); } }
  // 石柱：位置由樓層指定 [[x, z, 半徑], …]
  for (const [x, z, r] of Array.isArray(D.col) ? D.col : []) { const y = o.h(x, z), top = o.ceil(x, z) || y + 8, h = top - y, sd = rnd(); o.block(x, z, r * 1.15); o.add({ x, z, r: Math.max(h / 2, r * 2), y0: y, fn(b, lod) { if (lod === 3) { b.box(x, y - .4, z, r * 1.7, h + .8, r * 1.7, { skip: 12 }); return; } const n = lod === 2 ? 7 : lod ? 10 : 16; b.mat(M.ROCK, tone(1), 1).aux(3); b.seed(sd); const P = [], q = lod === 2 ? 9 : 26; for (let i = 0; i <= q; i++) { const t = i / q, u = t * (h * .55) + sd * 5, l = u - Math.floor(u), w = .60 + 1.2 * Math.pow(Math.abs(t - .52) * 2, 2.2) + (lod === 2 ? .08 * Math.sin(i * 2.1 + sd * 30) : .30 * Math.pow(1 - l, 2) - .08) + .10 * Math.sin(t * 9 + sd * 30); P.push([r * w, -.4 + (h + 1) * t]); } b.mat(M.ROCK, [.74, .70, .63], 1).aux(3); b.lathe(x, y, z, P, n, j => .50 + .45 * Math.sin(j / q * 3.14), .86); /* 一節一節往下淌出來的，不是樹幹 */ for (let i = 0; i < (lod === 2 ? 0 : 7); i++) { const a = i / 7 * 6.283 + sd * 9, e = r * (.75 + .2 * Math.sin(i * 5)); b.lathe(x + Math.cos(a) * e, y, z + Math.sin(a) * e, [[r * .42, -.3], [r * .26, h * .16], [r * .16, h * .5], [r * .24, h * .86], [r * .4, h + .4]], 6, .75, .9); } } }); }
}

// ================= 閘門：黑石門框兩扇鐵片（原點在門檻中央，+z 為正面） =================
SH.frame = (b, lod, w, h) => { const c = [.52, .49, .55]; b.mat(M.STONE, c, .95); for (const s of [-1, 1]) b.tbox(s * (w / 2 + .45), -.6, 0, 1.1, 1.5, .9, 1.25, h + .6, { a0: .55 }); b.box(0, h, 0, w + 2.2, .9, 1.4, { ch: .07, skip: 0 }); if (lod < 2) { b.mat(M.ASHLAR, [.40, .385, .43]); b.box(0, h + .9, 0, w + 1.5, .5, 1.1, { ch: .05, skip: 4 }); } };
SH.leaf = (b, lod, w, h) => { b.mat(M.IRON, [.60, .55, .56], .9); b.box(0, .03, 0, w, h - .05, .22, { ch: .02, skip: 0 }); b.mat(M.IRON, [.60, .55, .56], 1.35); for (const y of [.35, h * .5, h - .5]) b.box(0, y, 0, w - .1, .24, .36, { ch: .02, skip: 0 }); for (const x of [-w / 2 + .15, -.12, .12, w / 2 - .15]) b.box(x, .1, 0, .16, h - .2, .32, { ch: .02, skip: 0 }); b.mat(M.GLOW, [.55, .08, .04]).aux(0); b.box(0, h * .5 - .1, 0, .3, .42, .40, { skip: 12 }); };

// ================= 共用的小件 =================
const RED = [1, .30, .10], IRON = [.62, .60, .63];
// 石柱（原點在地面，h 高, r 半徑）
SH.column = (b, lod, h, r) => { if (lod === 3) { b.box(0, -.5, 0, r * 1.9, h + .5, r * 1.9, { skip: 12 }); return; } const n = lod === 2 ? 6 : lod ? 10 : 18; b.mat(M.STONE, [.50, .475, .53]).aux(0); b.lathe(0, 0, 0, [[r * 1.55, -.3], [r * 1.55, .34], [r * 1.35, .52], [r * 1.12, .72]], n); b.mat(M.ASHLAR, [.42, .40, .45]); b.lathe(0, 0, 0, [[r * 1.02, .70], [r, h * .5], [r * .9, h - 1.1]], n); b.mat(M.STONE, [.50, .475, .53]); b.lathe(0, 0, 0, [[r * .92, h - 1.15], [r * 1.2, h - .8], [r * 1.6, h - .3], [r * 1.7, h + .3]], n); };
// 吊燈：y 離地；鏈一路到頂
SH.hang = (o, x, z, y, q) => { const v = SH.vault(o.cv, o.F.shell && o.F.shell.dome), gy = o.h(x, z), top = v(x + o.x, z + o.z) - o.y; o.at(x, z, 0, (b, lod) => { if (lod === 3) return; const r = q.r || .30, h = r * 1.6; b.mat(M.GLOW, [1, .20, .06]).aux(0); b.lathe(0, 0, 0, [[r * .55, -h], [r, -h * .4], [r, h * .4], [r * .5, h]], lod === 2 ? 5 : 10); b.mat(M.IRON, IRON, .8); b.box(0, h, 0, .05, top - gy - y - h, .05, { skip: 12 }); if (lod < 2) { b.lathe(0, h - .04, 0, [[0, .30], [r * .5, .16], [r * 1.35, 0], [r * 1.3, -.05]], 10); b.lathe(0, -h - .02, 0, [[r * .7, .05], [r * .4, -.06], [0, -.2]], 8); for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .78, X = Math.sin(a) * r * 1.04, Z = Math.cos(a) * r * 1.04; b.box(X, -h, Z, .035, h * 2, .035, { skip: 12 }); } } }, { y: gy + y, r: 3, dark: true, noSh: true }); return o.lamp(Object.assign({ x, z, y: gy + y, h: .5, c: RED }, q)); };
// 休息燈：石座上一盞小油燈，旁邊吊籠的鐵框。樓層要自己做就在 lamps 裡寫 own: true
SH.restLamp = (o, l) => { if (l.own) return; o.at(l.x, l.z, l.yaw || 0, (b, lod) => { if (lod === 3) { b.box(0, 0, 0, .9, 1.1, .9, { skip: 4 }); return; } const n = lod === 2 ? 6 : 16; b.mat(M.STONE, [.56, .52, .54]).aux(0); b.lathe(0, 0, 0, [[.52, -.1], [.52, .14], [.40, .22], [.26, .34], [.22, .74], [.40, .92], [.44, 1.02], [.0, 1.02]], n); b.mat(M.BRONZE, [.80, .62, .42]); b.lathe(0, 1.02, 0, [[.10, 0], [.07, .10], [.24, .22], [.26, .27], [.0, .24]], n); b.mat(M.GLOW, [1, .62, .22]).aux(0); b.lathe(0, 1.27, 0, [[.0, 0], [.07, .05], [.055, .15], [0, .30]], lod === 2 ? 4 : 8);
  if (lod < 2) { b.mat(M.CLOTH, [.55, .42, .34]); b.box(.0, .02, .95, 1.1, .07, .62, { ch: .03, skip: 4 }); } }, { r: 2 }); o.lamp({ x: l.x, z: l.z, y: 1.45, up: true, R: 8, k: 1.05, h: .42, c: [1, .62, .26], id: l.id }); };
// 每道門的石框
SH.doorFrames = o => { for (const d of o.F.doors) if (d.frame !== false) o.at(d.x, d.z, d.yaw || 0, (b, lod) => SH.frame(b, lod, d.w || 5, d.h || 5), { r: Math.max(d.w || 5, d.h || 5) }); };
