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
SH.vault = (cv, rb) => (x, z) => { const q = cv.at(x, z), b = Math.min(rb || 7, Math.max(q.H - q.w, 1.2) * 1.8), t = clamp(-q.d / b, 0, 1); return q.h + q.w + Math.max(q.H - q.w, 0) * Math.sqrt(1 - (1 - t) * (1 - t)); };

// ================= 砌成的殼（黑石、黑鐵漆共用） =================
// { wall, trim, floor, ceil 色；mWall, mTrim, mFloor, mCeil 材質；pier 壁柱間距（0 = 不要）, pierW, rib 頂肋, plinth 踢腳高, cornice 簷線, dome 起拱半徑,
//   floorOf(x, z, h) → { m, c, aux } 換地面材質；null = 這裡沒有地（水池，自己蓋）；wallOf(p) → { m, c } 或 null = 這一段不砌牆 }  座標以樓層中心為原點
const LOOK = {
  stone: { wall: [.40, .385, .43], trim: [.50, .475, .53], floor: [.36, .345, .39], ceil: [.30, .29, .33], mWall: M.ASHLAR, mTrim: M.STONE, mFloor: M.FLAG, mCeil: M.ASHLAR, pier: 5.2, pierW: .95, rib: true, plinth: .7, cornice: true },
  iron: { wall: [.20, .17, .19], trim: [.55, .47, .43], floor: [.27, .25, .28], ceil: [.17, .15, .17], mWall: M.LACQ, mTrim: M.IRON, mFloor: M.FLAG, mCeil: M.PLANK, pier: 4.2, pierW: .7, rib: true, plinth: .5, cornice: true }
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
          if (flip) b.face(v[0], v[1], v[2], v[3], -B.u, y0, 0, g(y0), g(y1)); else b.face(v[1], v[0], v[3], v[2], A.u, y0, 0, g(y0), g(y1)); } }
      if (q.pier) { const n = Math.max(3, Math.round(lp.len / q.pier)); for (let k = 0; k < n; k++) { const u = (k + .5) * lp.len / n, i = Math.floor(u / lp.len * N); if (i < a || i >= b1) continue; const A = P[i], bb = P[i + 1], f = u / lp.len * N - i, x = lerp(A.x, bb.x, f) - OX, z = lerp(A.z, bb.z, f) - OZ, w = q.wallOf ? q.wallOf({ x, z, nx: A.nx, nz: A.nz, u, pier: true }) : undefined; if (w === null || w && w.pier === false) continue;
        const h = A.h - OY, T = A.w, W = q.pierW; b.push(x, h, z, Math.atan2(A.nx, A.nz)); if (lod === 3) b.box(0, -1, .18, W + .16, T + 1.4, .62, { skip: 12 }); else { b.mat(q.mTrim, q.trim, .95); if (lod < 2) { b.box(0, -1, .22, W + .3, 1 + q.plinth + .16, .86, { ch: .05, skip: 4, a0: .5 }); b.mat(q.mWall, q.wall, 1.12); b.box(0, q.plinth + .16, .18, W, T - q.plinth - 1.0, .58, { ch: .06, skip: 12, a0: .62 }); b.mat(q.mTrim, q.trim); b.tbox(0, T - .84, .22, W, .66, W + .42, 1.05, .5, { skip: 12 }); b.box(0, T - .36, .22, W + .42, .7, 1.05, { ch: .04, skip: 8 }); } else b.box(0, -1, .18, W, T + 1.3, .6, { skip: 13, a0: .6 }); }
        b.pop();
        if (q.rib && lod < 2) { b.mat(q.mTrim, q.trim, .82); let px = x, pz = z, py = h + T; for (let r = 1.1; r <= 9.9; r += 1.1) { const X = x + A.nx * r, Z = z + A.nz * r, d = cv.at(X + OX, Z + OZ).d; if (d > -r * .82 && r > 2) break; const y = V(X + OX, Z + OZ) - OY - .06; b.beam([px, py, pz], [X, y, Z], .42, .42, { ao: .8 }); px = X; pz = Z; py = y; } } } }
    } }); } }
  // 地與頂：2 公尺一格，不平的地方細分
  const T = 16, tile = (ti, tj, top) => {
    const f = top ? (x, z) => V(x, z) - OY : (x, z) => cv.at(x, z).h - OY, C = (x, z) => cv.at(x, z).d;
    o.add({ x: (ti + .5) * T - OX, z: (tj + .5) * T - OZ, r: 12, noSh: top, fn(b, lod) {
      const vert = (x, z, h) => { const e = .3, hx = (f(x + e, z) - f(x - e, z)) / (2 * e), hz = (f(x, z + e) - f(x, z - e)) / (2 * e), l = hyp(hx, 1, hz), k = top ? -1 : 1, d = C(x, z), ao = top ? clamp(.62 - d * .05, .5, .9) : clamp(.5 - d * .22, .42, 1), t = hyp(1, hx); return b.V(x - OX, h, z - OZ, -hx / l * k, k / l, -hz / l * k, 1 / t, hx / t, 0, x - OX, top ? z - OZ : OZ - z, ao); };
      const quad = (x, z, w, H) => { const m = !top && q.floorOf ? q.floorOf(x + w / 2 - OX, z + w / 2 - OZ, H[0]) : undefined; if (m === null) return; b.mat(m && m.m != null ? m.m : top ? q.mCeil : q.mFloor, m && m.c || (top ? q.ceil : q.floor)).aux(m && m.aux || 0); b.seed(23); const A = vert(x, z, H[0]), B = vert(x + w, z, H[1]), Cc = vert(x + w, z + w, H[2]), D = vert(x, z + w, H[3]); if (top) b.Q(A, B, Cc, D); else b.Q(D, Cc, B, A); };
      const cell = (x, z, w) => { const m = (x + w / 2), n = (z + w / 2), d = C(m, n); if (d > .75 + w * .8) return; const H = [f(x, z), f(x + w, z), f(x + w, z + w), f(x, z + w)]; const tol = top ? (lod === 3 ? .5 : lod === 2 ? .3 : .12) : (lod === 2 ? .10 : .035); let sub = w > (lod === 2 || lod === 3 ? .9 : .45) && (Math.abs(f(m, n) - (H[0] + H[2]) / 2) > tol || Math.abs(H[0] + H[2] - H[1] - H[3]) > tol * 2 || Math.abs(f(m, z) - (H[0] + H[1]) / 2) > tol || Math.abs(f(x, n) - (H[0] + H[3]) / 2) > tol); if (!sub && !top && q.floorOf && w > .9) { const g = p => { const a = q.floorOf(p[0] - OX, p[1] - OZ, 0); return a === null ? 'x' : a ? '' + a.m + a.c : ''; }, a = g([x + .01, z + .01]); sub = a !== g([x + w, z]) || a !== g([x + w, z + w]) || a !== g([x, z + w]) || a !== g([m, n]); }
        if (sub) { const h = w / 2; cell(x, z, h); cell(x + h, z, h); cell(x, z + h, h); cell(x + h, z + h, h); } else quad(x, z, w, H); };
      for (let i = 0; i < T; i += 2) for (let j = 0; j < T; j += 2) cell(ti * T + i, tj * T + j, 2);
    } });
  };
  for (let tj = Math.floor((cv.z0 - 1) / T); tj * T < cv.z1 + 1; tj++) for (let ti = Math.floor((cv.x0 - 1) / T); ti * T < cv.x1 + 1; ti++) { let hit = false; for (let a = 0; a <= 8 && !hit; a++) for (let c = 0; c <= 8 && !hit; c++) hit = cv.at((ti + a / 8) * T, (tj + c / 8) * T).d < 1.5; if (hit) { tile(ti, tj, false); if (q.top !== false) tile(ti, tj, true); } }
}
SH.stone = (o, spec) => masonry(o, spec, 'stone');
SH.iron = (o, spec) => masonry(o, spec, 'iron');
// 活岩：同礦洞與祕境的洞壁；選項照 R.cavern（wall, ground, bump, floorMat …）
SH.rock = (o, spec) => R.cavern(Object.assign({ wall: [.42, .37, .40], ground: [.40, .35, .37], noSh: true, seed: 60 }, spec, { cave: o.cv, lamps: o.slot.lamps }));

// ================= 閘門：黑石門框兩扇鐵片（原點在門檻中央，+z 為正面） =================
SH.frame = (b, lod, w, h) => { const c = [.52, .49, .55]; b.mat(M.STONE, c, .95); for (const s of [-1, 1]) b.tbox(s * (w / 2 + .45), -.6, 0, 1.1, 1.5, .9, 1.25, h + .6, { a0: .55 }); b.box(0, h, 0, w + 2.2, .9, 1.4, { ch: .07, skip: 0 }); if (lod < 2) { b.mat(M.ASHLAR, [.40, .385, .43]); b.box(0, h + .9, 0, w + 1.5, .5, 1.1, { ch: .05, skip: 4 }); } };
SH.leaf = (b, lod, w, h) => { b.mat(M.IRON, [.60, .55, .56], .9); b.box(0, .03, 0, w, h - .05, .22, { ch: .02, skip: 0 }); b.mat(M.IRON, [.60, .55, .56], 1.35); for (const y of [.35, h * .5, h - .5]) b.box(0, y, 0, w - .1, .24, .36, { ch: .02, skip: 0 }); for (const x of [-w / 2 + .15, -.12, .12, w / 2 - .15]) b.box(x, .1, 0, .16, h - .2, .32, { ch: .02, skip: 0 }); b.mat(M.GLOW, [.55, .08, .04]).aux(0); b.box(0, h * .5 - .1, 0, .3, .42, .40, { skip: 12 }); };
