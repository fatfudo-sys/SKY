// 99-sx-sc-0a-pass.js — 露天的關口 MD.shell.pass：鎮西關的關城（XX.xiguan.build）、關外的山谷（分層岩壁、碎石坡、踩硬的谷底）、看不見的擋，以及日落 → 月升 → 血月 → 天亮的天。
//   樓層座標：+z 朝關外（西），y = 0 是關內地面。floor.shell = { kind: 'pass', part: 1 守關 | 2 出關 }
//   XX.shouchao（SC）在這裡先立起來：WZ TOP bows rocks climb valley(x, z) half(z) mid(z) mood(v, 秒)。數字與接口見 docs/modules/fuben-shouchao.md
const XX = window.XX, MD = XX && XX.modi, K = XX && XX.qzKit, R = XX && XX.rsite, SOL = XX && XX.solid, XG = XX && XX.xiguan;
if (!MD || !MD.shell || !MD.shell.barrier || !K || !R || !SOL || !XG || !XG.build) return;
const M = K.M, KP = K.parts, TC = KP.TC, PI = Math.PI, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, err = (w, e) => XX.logErr && XX.logErr('modi:pass.' + w, e);
const vn = R.vn, n3 = R.n3, h3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 269.5 + z * 311.7) * 43758.5453; return s - Math.floor(s); };

const SC = XX.shouchao = { WZ: -16, TOP: 12, look: {} };
MD.shell.openAir.add('pass');

// ================= 第 1 層的尺寸 =================
const WZ = SC.WZ, TOP = SC.TOP, GD = 9.6, HW = 7.5, D = XG.D, GX = XG.GX;                       // 城樓段比青州那一座厚一公尺、城樓窄七公尺：前後走道各 3.5 公尺、兩側走得過去
const ST = SC.STAIR = { a: 22.6, w: 7, run: 21 }, YD = SC.YARD = { x: 26, z0: -56, z1: WZ - D };      // 石階、校場
SC.TOWER = [HW + 2.15, 5.65];                                                                // 城樓底層半寬、半深（以 WZ 為中心）
SC.climb = [{ x: -31.3, z: WZ + D - .6 }, { x: 31.3, z: WZ + D - .6 }];                      // 打壞的雉堞：猿從這裡翻上來
SC.bows = []; for (const s of [-1, 1]) XG.BOW.forEach((q, i) => SC.bows.push({ id: 'sc_bow_' + SC.bows.length, x: s * q, y: TOP + .04, z: WZ + 4.5, yaw: -s * .05 * (i + 1) }));
SC.rocks = [-8.4, -5, 5, 8.4].map((x, i) => ({ id: 'sc_rock_' + i, x, z: WZ + 8.1 }));       // 城樓外側走道，正對門洞兩邊

// ================= 走得到哪裡（第 1 層）：兩個方盒、兩道斜坡、一圈牆頂 =================
const rect = (x, z, x0, z0, x1, z1) => Math.max(x0 - x, x - x1, z0 - z, z - z1), G1 = [9, 0];
SC.area = {
  box: [-42, -58, 42, -6],
  at(x, z) {
    const a = Math.abs(x), q = z - WZ, tower = a < GX + .1, inner = tower ? -GD : -D;
    const st = rect(a, z, ST.a + .3, WZ - D - ST.run - 2, ST.a + ST.w - .3, WZ - D + 2.6), side = rect(a, z, ST.a - .15, WZ - D - ST.run, ST.a + ST.w + .5, 99);
    const yard = Math.max(rect(x, z, -YD.x, YD.z0, YD.x, tower ? WZ - GD - .3 : YD.z1 - .25), -side);
    const wall = Math.max(Math.min(rect(a, q, -1, -D + .62, 40.4, D - .62), rect(a, q, -1, -GD + .62, GX - .1, GD - .62)), -rect(a, q, -1, -SC.TOWER[1], SC.TOWER[0], SC.TOWER[1]));
    G1[0] = Math.min(st, yard, wall);
    G1[1] = q > inner - .12 ? TOP : a > ST.a - .1 && a < ST.a + ST.w + .4 && q > -D - ST.run ? TOP * clamp((q + D + ST.run) / ST.run, 0, 1) : 0;
    return G1;
  }
};

// ================= 山谷的形狀 =================
// 谷底中線：先微微擺動，一百二十公尺以外往 -x 大轉彎，盡頭看不到底
SC.mid = z => (z < 20 ? 0 : 2.6 * Math.sin((z - 20) * .052) * sst(20, 60, z)) - (z > 112 ? (z - 112) ** 2 * .0175 : 0);
SC.half = z => lerp(29, 20, sst(-5, 118, z));
// 離可以站的地方多遠（公尺，外面為正）。第 1 層：校場的方盒 + 牆 + 山谷；第 2 層：廳與路 + 背後那道關牆前的空地
const ZF = WZ + D - .3;      // 牆的外面那一面
function dist1(x, z) {
  const a = Math.abs(x); if (z > ZF) return Math.abs(x - SC.mid(z)) - SC.half(z);
  const wall = a - 41.6, yard = a - 29.9, road = Math.abs(x + sst(-62, -130, z) * 34) - lerp(27, 13, sst(-57, -76, z));
  return z > WZ - D - .5 ? wall : z > -57 ? yard : road;
}
const apron = (x, z) => { const h = lerp(41, 9, sst(-57, -43, z)); return Math.max(Math.abs(x) - h, z + 43, -90 - z); };
const dist2 = (cv, s) => (x, z) => Math.min(cv.at(x + s.x, z + s.z).d, apron(x, z));
// 岩壁的斷面：離谷底多遠 → 多高。先一段碎石坡，再一階一階的岩層。z 方向上岩層慢慢起伏（y 先扣掉起伏再查表）
const TREAD = [1.6, 3.2, 1.4, 3.8, 1.8, 5], RISE = [6.5, 5, 8, 5.5, 7, 5], LEAN = .16;
const prof = (w1, h1, hs) => { const P = [[-9, -2.2], [0, 0], [w1 * .45, h1 * .32], [w1, h1]]; let a = w1, y = h1; for (let i = 0; i < RISE.length; i++) { a += RISE[i] * hs * LEAN; y += RISE[i] * hs; P.push([a, y]); a += TREAD[i] * hs; P.push([a, y + .5]); } P.push([a + 60, y + 12]); return P; };
const PROF = {
  yard: prof(1.1, 1.0, .72), wall: prof(.2, .4, .8), near: prof(13.5, 8.2, .86), far: prof(8.5, 6, 1.02), two: prof(4.2, 3.0, .72)
};
const yOf = (P, a) => { for (let i = 1; i < P.length; i++) if (a <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (a - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };
const aOf = (P, y) => { for (let i = 1; i < P.length; i++) if (y <= P[i][1]) return lerp(P[i - 1][0], P[i][0], (y - P[i - 1][1]) / (P[i][1] - P[i - 1][1])); return 999; };
const zone1 = z => z > ZF ? [PROF.near, PROF.far, sst(6, 70, z)] : z > WZ - D - .5 ? [PROF.wall, PROF.wall, 0] : [PROF.yard, PROF.yard, 0];
const ONE = [PROF.two, PROF.two, 0];
// 凹凸：山溝與山鼻（大）、岩塊（小）。只往外退，不往谷底長，走得到的地方永遠是空的
const gully = (x, z) => 9.5 * Math.max(0, vn(x * .062 + 3, z * .062) - .36) + 2.6 * Math.abs(vn(x * .15, z * .15 + 9) - .5) * 2, sway = (x, z) => (vn(x * .021 + 5, z * .021 + 40) - .5) * 8 + (vn(x * .09, z * .09 + 7) - .5) * 1.8;
function rockY(d, x, z, Z) {      // 平均的岩面高：給獸群、箭、觀戰的人用
  const g = d - gully(x, z) * sst(0, 7, d) - 1.6 * sst(8, 16, d); if (g <= 0) return -9; return lerp(yOf(Z[0], g), yOf(Z[1], g), Z[2]) + sway(x, z) * sst(3, 14, g);
}
// 谷底：踩硬的土，中間一道淺溝，邊上慢慢抬起來
const floor1 = (x, z) => { if (z < ZF) return z < -57.5 ? (vn(x * .11, z * .11) - .5) * .5 * sst(-57.5, -62, z) - .02 : 0; const u = (x - SC.mid(z)) / SC.half(z), k = sst(ZF, 6, z); return k * (-.35 + .55 * u * u + (vn(x * .085 + 4, z * .085) - .5) * .75 + (vn(x * .27, z * .27 + 3) - .5) * .28 - .42 * sst(3.4, .8, brook(x, z)) + .16 * sst(5.4, 3.8, brook(x, z)) * sst(2.6, 3.8, brook(x, z))); };
SC.valley = (x, z) => { const f = floor1(x, z); if (z < WZ + D) return f; const d = dist1(x, z); return d > 0 ? Math.max(f, rockY(d, x, z, zone1(z))) : f; };
// 第 2 層的地面起伏（走得到的地方都要吃得下一步）
// 枯河床（V2）：一道乾掉的水溝斜斜穿過去。傳回離溝心多遠
const bed = SC.bed = (x, z) => { const a = (x - 17) * .66 - (z + 2) * .75, c = (x - 17) * .75 + (z + 2) * .66; return Math.abs(c - 1.8 * Math.sin(a * .24 + .4) + .8) + 6 * sst(13, 19, Math.abs(a)); };
SC.ground2 = (x, z) => (vn(x * .09 + 11, z * .09) - .5) * 1.1 + (vn(x * .3, z * .3 + 5) - .5) * .22 - .40 * sst(3.4, .9, bed(x, z));

// ================= 岩壁、地面 =================
const LAYER = [[.70, .62, .53], [.55, .475, .41], [.80, .73, .63], [.60, .505, .43], [.47, .425, .39], [.73, .63, .52]], SCREE = [.62, .55, .47];
const layer = (x, y, z) => { const v = (y - sway(x, z)) * .42 + n3(x * .06, y * .05, z * .06) * 1.6 + 40, i = Math.floor(v), f = sst(.72, 1, v - i), A = LAYER[(i % 6 + 6) % 6], B = LAYER[((i + 1) % 6 + 6) % 6]; return [lerp(A[0], B[0], f), lerp(A[1], B[1], f), lerp(A[2], B[2], f)]; };
// 一片岩壁。d(x, z) 樓層座標；cell 格大小；y1 頂；solid：要不要碰撞（鏡頭、視線）
function cliffs(o, q) {
  if (q.soil === undefined) q.soil = S1;
  const s = o.slot, Zo = q.zone, d = q.d;
  R.skin({ name: 'modi', cell: q.cell, x0: q.x0 + s.x, x1: q.x1 + s.x, z0: q.z0 + s.z, z1: q.z1 + s.z, y0: s.y - 2.2, y1: s.y + (q.y1 || 44), open: true, seed: 40, aux: 4, floorMat: M.SOIL, solid: q.solid, noSh: q.noSh, noSolid: (x, y) => y > s.y + (q.top || 14.5),
    col: (X, Z) => { const x = X - s.x, z = Z - s.z; if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) return null; const e = d(x, z); if (e < (q.step && q.step(z) ? -15 : -2.5) || e > q.deep) return null; return { e, g: e - gully(x, z) * sst(0, 7, e), w: sway(x, z), Z: Zo(z), k: q.keep ? q.keep(x, z) : 1 }; },
    f: (X, y, Z, c) => { const x = X - s.x, z = Z - s.z, Y = y - s.y, t = sst(3, 14, c.g), y0 = Y - c.w * t, P = c.Z, a = P[2] > 0 ? lerp(aOf(P[0], y0), aOf(P[1], y0), P[2]) : aOf(P[0], y0);
      const up = sst(P[0][3][1] * .6, P[0][3][1] + 2, Y) * c.k, bx = x * .82 + z * .57, bz = z * .82 - x * .57, by = Y * .55 + n3(x * .05, 0, z * .05) * 3;
      const blk = (h3(Math.floor(bx / 3.1 + Math.floor(by) * .37), Math.floor(by), Math.floor(bz / 3.1)) - .5) * 1.25 + (h3(Math.floor(bx / 1.4), Math.floor(by * 2.1) + 60, Math.floor(bz / 1.4)) - .5) * .5, n = n3(x * .33, Y * .30, z * .33) * 1.5;
      const big = (n3(x * .046, Y * .085, z * .046) + .5) * 5.2 * sst(9, 16, Y - c.w);
      const F = c.g - a - big - Math.abs(.62 + (blk + n) * .95) * up - (1 - up) * n3(x * .5, Y * .5, z * .5) * .35 * Math.min(1, Math.max(c.e, 0)) - (q.back || 0); return q.cap ? Math.min(F, q.cap(x, z) - Y + (blk + n) * .4) : F; },
    tint: (X, y, Z, nx, ny, nz) => { const x = X - s.x, z = Z - s.z, Y = y - s.y, L = layer(x, Y, z), k = sst(.62, .86, ny), F = q.soil && Y < 5 && ny > .55 ? q.soil(x, z) : null, n = .86 + .28 * vn(x * .4 + Y * .3, z * .4) + (h3(Math.round(x), Math.round(Y), Math.round(z)) - .5) * .10, g = q.tone || 1; const c = [lerp(L[0] * 1.12, SCREE[0], k) * n * g, lerp(L[1] * 1.10, SCREE[1], k) * n * g, lerp(L[2] * 1.08, SCREE[2], k) * n * g]; if (F) { const f = k * sst(4.5, .8, Y); for (let i = 0; i < 3; i++) c[i] = lerp(c[i], F[i], f); } return c; },
    ao: (X, y, Z, nx, ny, nz, c) => clamp((ny > .6 ? .92 : .70 + .22 * ny) * (.80 + .55 * (n3((X - s.x) * .31, (y - s.y) * .3, (Z - s.z) * .31) + .35)) * (c ? lerp(.80, 1, sst(0, 9, y - s.y)) : 1), .25, 1) });
}
// 谷底：16 公尺一塊的高度網格，頂點共用、法線是連續的；顏色照踩踏、枯草、碎石變
const GROUND = [.70, .615, .515];
// 谷底一道乾掉的水溝，左右擺
const brook = (x, z) => Math.abs(x - SC.mid(z) - 11 * Math.sin(z * .047 + 1.1) - 3 * Math.sin(z * .13));
function ground(o, q) {
  const T = 16, h = q.h, d = q.d, n0 = (x, z) => { const e = .6, a = h(x - e, z) - h(x + e, z), c = h(x, z - e) - h(x, z + e), l = hyp(a, 2 * e, c); return [a / l, 2 * e / l, c / l]; };
  for (let tj = Math.floor(q.z0 / T); tj * T < q.z1; tj++) for (let ti = Math.floor(q.x0 / T); ti * T < q.x1; ti++) {
    const x0 = ti * T, z0 = tj * T; let hit = false; for (let a = 0; a <= 8 && !hit; a++) for (let c = 0; c <= 8 && !hit; c++) hit = d(x0 + a * 2, z0 + c * 2) < 3; if (!hit) continue;
    o.add({ x: x0 + T / 2, z: z0 + T / 2, r: 12, noSh: true, solid: false, fn(b, lod) {
      const g = lod === 0 ? 1 : lod === 1 ? 2 : 4, m = T / g + 1, id = new Int32Array(m * m).fill(-1), U0 = Math.round(x0 / 48) * 48, V0 = Math.round(z0 / 48) * 48; b.mat(M.SOIL, [1, 1, 1]); b.seed(40);
      const at = (i, j) => { const k = j * m + i; if (id[k] >= 0) return id[k]; const x = x0 + i * g, z = z0 + j * g, nn = n0(x, z), c = q.tint(x, z), e = d(x, z); b.cr = clamp(c[0] * 128, 0, 255); b.cg = clamp(c[1] * 128, 0, 255); b.cb = clamp(c[2] * 128, 0, 255); b.aux(100 + 100 * (c[3] || 0)); return id[k] = b.V(x, h(x, z) - (e > 1.5 ? .1 : 0), z, nn[0], nn[1], nn[2], 1, 0, 0, x - U0, z - V0, clamp(1 - .22 * sst(-3, 2, e), .5, 1)); };
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { if (d(x0 + (i + .5) * g, z0 + (j + .5) * g) > 3 + g) continue; b.Q(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)); }
    } });
  }
}
// 谷底的顏色：track(x, z) 0…1 獸群與車馬踩過的那一條
const soil = (track, dry) => (x, z) => { const t = track(x, z), a = vn(x * .12 + 7, z * .12), c = vn(x * .43, z * .43 + 11), k = .84 + .30 * a + (c - .5) * .22, gr = sst(.56, .78, vn(x * .075 + 60, z * .075)) * (1 - t); let r = GROUND[0] * k, g = GROUND[1] * k, u = GROUND[2] * k; const w = .62 * t * (.45 + .75 * c) * (.7 + .5 * a); r = lerp(r, .44, w); g = lerp(g, .355, w); u = lerp(u, .285, w); const du = sst(.60, .80, vn(x * .19 + 30, z * .19 + 4)) * .45; r = lerp(r, .80, du * .5); g = lerp(g, .73, du * .5); u = lerp(u, .62, du * .5); r = lerp(r, .60, gr * .55); g = lerp(g, .55, gr * .55); u = lerp(u, .37, gr * .55); if (dry) { const q = sst(3.2, .9, dry(x, z)) * (.55 + .5 * c); r = lerp(r, .80, q * .7); g = lerp(g, .765, q * .7); u = lerp(u, .70, q * .7); return [r, g, u, t * (1 - q)]; } return [r, g, u, t]; };
const S1 = soil((x, z) => track1(x, z), (x, z) => brook(x, z));

// ================= 散在谷裡的東西：落石、枯草、枯樹 =================
const stone = (b, lod, r, sd, sq) => { const L = LAYER[Math.floor(sd * 97) % 6]; b.mat(M.ROCK, [L[0] * 1.12, L[1] * 1.08, L[2] * 1.05], 1).aux(4); b.lump(0, r * .12, 0, r, r * (sq || .74), r * .88, lod === 0 ? 13 : lod === 1 ? 9 : 6, lod === 0 ? 9 : lod === 1 ? 6 : 4, .34, KP.rng(sd)); };
function rocks(o, L, h) {
  for (const [x, z, r, sd, on] of L) if (r >= .9) o.at(x, z, sd * 6.28, (b, lod) => { if (lod === 3) { if (on) { b.mat(M.ROCK); b.box(0, -r * .4, 0, r * 1.45, r * 1.15, r * 1.3); } return; } stone(b, lod, r, sd); }, { y: h(x, z), r: r * 1.6, solid: !!on });
  // 小的一塊地併成一件：近的看得到稜角，遠的只剩幾顆
  tiles(o, L.filter(q => q[2] < .9), (b, lod, A) => { for (const [x, z, r, sd] of lod === 2 ? A.filter(q => q[2] > .42) : lod === 1 ? A.filter(q => q[2] > .2) : A) { const L_ = LAYER[Math.floor(sd * 97) % 6], k = .92 + .3 * (sd * 13 % 1); b.mat(M.ROCK, [L_[0] * k, L_[1] * k, L_[2] * k], 1).aux(4); b.seed(40); b.push(x, h(x, z) + r * .06, z, sd * 6.28); b.lump(0, 0, 0, r, r * .66, r * .84, lod === 0 && r > .3 ? 8 : 5, lod === 0 && r > .3 ? 5 : 3, .36, KP.rng(sd)); b.pop(); } });
}
function tiles(o, L, fn) { const C = new Map(); for (const q of L) { const k = Math.floor(q[0] / 16) + ',' + Math.floor(q[1] / 16); C.has(k) ? C.get(k).push(q) : C.set(k, [q]); } for (const [k, A] of C) { const [i, j] = k.split(',').map(Number); o.add({ x: i * 16 + 8, z: j * 16 + 8, r: 12, noSh: true, solid: false, fn(b, lod) { if (lod < 3) fn(b, lod, A); } }); } }
// 一叢一叢的枯草：一塊地一件，遠處稀一點
const grass = (o, L, h) => tiles(o, L, (b, lod, A) => { for (const [x, z, s, sd] of lod === 2 ? A.filter((q, i) => i % 2 === 0) : A) { const y = h(x, z), n = lod === 0 ? 24 : lod === 1 ? 9 : 3, R = KP.rng(sd), t = .66 + .4 * sd; b.mat(M.LEAF, [.50 * t, .44 * t, .28 * t], 1).aux(0); for (let i = 0; i < n; i++) { const a = R() * 6.28, r = R() * .30 * s, H = (.16 + .36 * R()) * s, w = (lod === 0 ? .020 : lod === 1 ? .036 : .07) * s, lx = Math.sin(a) * (r + .24 * s * R() + .06), lz = Math.cos(a) * (r + .24 * s * R() + .06), X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, c = Math.cos(a + .6) * w, q = Math.sin(a + .6) * w; b.tri([X - c, y - .05, Z - q], [X + c, y - .05, Z + q], [x + lx, y + H, z + lz], 0, 0, 1); } } });
// 枯樹：drop 真 = 被撞斷、倒在地上
function tree(b, lod, sd, H, down) { const R = KP.rng(sd), n = lod === 0 ? 8 : lod === 1 ? 6 : 4; b.mat(M.BARK, [.62, .52, .44], 1).aux(0);
  const br = (p, a, e, l, r, k) => { const q = [p[0] + Math.sin(a) * Math.cos(e) * l, p[1] + Math.sin(e) * l, p[2] + Math.cos(a) * Math.cos(e) * l]; b.pole(p, q, r, r * .62, Math.max(3, n - k), 0); if (k >= (lod === 0 ? 4 : lod === 1 ? 3 : 2) || r < .025) return; const m = k === 0 ? 3 : 2; for (let i = 0; i < m; i++) br(q, a + (R() - .5) * 2.6 + i * 6.28 / m * (k ? .5 : 1), clamp(e + (R() - .55) * .9 - (k ? 0 : .35), -.1, 1.35), l * (.58 + .22 * R()), r * .6, k + 1); };
  if (down) { b.pole([0, -.3, 0], [0, .9, .06], .26, .22, n, 2); b.push(.35, .45, 0, R() * 6.28, 0, 0); br([0, 0, 0], 0, .08, H * .5, .22, 0); b.pop(); } else { b.pole([0, -.4, 0], [.12, .5, 0], .34, .25, n, 0); br([.12, .5, 0], R() * 6.28, 1.35, H * .36, .25, 0); } }
SC.kit = { stone, rocks, grass, tree, soil, ground, cliffs, layer, LAYER };

// ================= 擋 =================
// 一條折線 [[x, z, h], …]；兩面都擋。h 是那裡的地高（擋從 h − 2 到 h + 8）
const line = (s, P) => ({ p: P.map(([x, z, h], i) => { const q = P[Math.min(i + 1, P.length - 1)], r = P[Math.max(i - 1, 0)], dx = q[0] - r[0], dz = q[1] - r[1], l = hyp(dx, dz) || 1; return { x: x + s.x, z: z + s.z, h: h + s.y, nx: -dz / l, nz: dx / l }; }) });
function fence1(s) {
  const L = [], zi = WZ - D + .5, zo = WZ + D - .5, gi = WZ - GD + .5, go = WZ + GD - .5, a = ST.a + .12, e = ST.a + ST.w - .12, z0 = WZ - D - ST.run, [tx, tz] = SC.TOWER, T2 = TOP + 1.7;      // 牆頂的擋從 11.7 起：不碰校場裡的人
  L.push([[-YD.x, YD.z0, 0], [YD.x, YD.z0, 0]], [[-3.9, WZ - GD - .15, 0], [3.9, WZ - GD - .15, 0]]);
  for (const k of [-1, 1]) {
    L.push([[k * YD.x, YD.z0, 0], [k * YD.x, z0 - 2.2, 0], [k * (e + .1), z0 - 2.2, 0], [k * (e + .1), z0, 0]]);
    L.push([[k * e, z0, 0], [k * e, WZ - D, TOP], [k * e, zi, T2], [k * 40.6, zi, T2], [k * 40.6, zo, T2], [k * (GX - .1), zo, T2], [k * (GX - .1), go, T2], [0, go, T2]]);
    L.push([[k * a, z0 + 5, 12 * 5 / ST.run + 1.7], [k * a, WZ - D, T2], [k * a, zi, T2], [k * (GX - .1), zi, T2], [k * (GX - .1), gi, T2], [0, gi, T2]]);
    L.push([[0, WZ - tz, T2], [k * tx, WZ - tz, T2], [k * tx, WZ + tz, T2], [0, WZ + tz, T2]]);
  }
  MD.shell.barrier(s, L.map(P => line(s, P)), null);
}

// ================= 蓋 =================
const track1 = (x, z) => z > ZF ? 1 - sst(.35, .85, Math.abs(x - SC.mid(z)) / SC.half(z)) : z < -57 ? 1 - sst(2, 5, Math.abs(x + sst(-62, -130, z) * 34)) : clamp(1.1 - sst(1, 7, Math.abs(x)) - .3 * vn(x * .3, z * .3), 0, 1) * .8 + .15;
function part1(o, spec) {
  const s = o.slot, put = (lx, lz, fn, y, yaw) => o.at(lx, lz + WZ, yaw || 0, fn, { y: y || 0, r: 14 });
  const mine = i => !(SC.look.bowTop && SC.look.bowTop(i) === false);
  XG.build(put, (lx, y, lz, l) => o.lamp(Object.assign({ x: lx, y, z: lz + WZ, R: 10, k: 1.1, h: .7, c: [1, .54, .22] }, l, { ck: 0, k: (l.k || 1.1) * (lz > 0 && y < 11 ? .30 : y < 11 ? .24 : .28) })), { shut: true, stair: ST, gd: GD, hw: HW, breach: SC.climb.map(q => q.x), bowTop: mine, field: false, solidStair: true, ground: () => 0 });
  if (spec.valley !== false) {
    cliffs(o, { d: dist1, zone: zone1, x0: -88, x1: 88, z0: -11.5, z1: 35, cell: 1.0, deep: 44, solid: true, top: 17, noSh: true });
    cliffs(o, { d: dist1, zone: zone1, x0: -84, x1: 80, z0: 32, z1: 100, cell: 1.45, deep: 40, solid: false, noSh: true });
    cliffs(o, { d: dist1, zone: zone1, x0: -170, x1: 66, z0: 95, z1: 206, cell: 2.3, deep: 42, solid: false, noSh: true });
    // 牆兩頭與校場兩邊：岩壁貼著牆，幾乎是直的
    cliffs(o, { d: dist1, zone: zone1, x0: -78, x1: 78, z0: -60, z1: -6, cell: 1.0, deep: 36, solid: true, noSh: true, y1: 34, top: 22, step: z => Math.abs(z - (WZ - D - .5)) < 2.6 });      // top：碰撞做到多高（人在牆頭，鏡頭會更高）。step：牆與校場的岩壁錯開的那一線，橫著的那一面也要長出來，不然看得到天
    cliffs(o, { d: dist1, zone: () => ONE, x0: -86, x1: 60, z0: -132, z1: -55, cell: 1.6, deep: 26, solid: false, noSh: true, y1: 34 });
    ground(o, { d: (x, z) => z > ZF ? dist1(x, z) : 9, h: floor1, x0: -170, x1: 66, z0: ZF, z1: 200, tint: S1 });
    ground(o, { d: (x, z) => z > WZ ? 9 : z < -57 ? dist1(x, z) : Math.abs(x) - 31, h: floor1, x0: -80, x1: 48, z0: -128, z1: WZ, tint: S1 });
    const r = KP.rng(.3717), A = [], B = [], h = SC.valley; for (let i = 0; i < 150; i++) { const z = 3 + r() * 150, k = r() < .5 ? -1 : 1, w = SC.half(z), u = i < 26 ? r() * .8 : .72 + r() * .62, x = SC.mid(z) + k * u * w, q = .35 + r() * r() * (u > .7 ? 2.6 : .9); if (z < 26 && u < .6) continue; A.push([x, z, q, r(), 0]); }
    for (let i = 0; i < 950; i++) { const z = -5 + r() * r() * 150, k = r() < .5 ? -1 : 1, x = SC.mid(z) + k * (SC.half(z) * (.86 + r() * .5)); if (vn(x * .09, z * .09 + 30) > .40) A.push([x, z, .10 + r() * r() * .62, r(), 0]); }
    for (let i = 0; i < 420; i++) { const z = 0 + r() * 110, x = SC.mid(z) + 11 * Math.sin(z * .047 + 1.1) + 3 * Math.sin(z * .13) + (r() + r() - 1) * 3.6; A.push([x, z, .08 + r() * r() * .4, r(), 0]); }
    for (let i = 0; i < 1500; i++) { const z = -2 + r() * r() * 120, k = r() < .5 ? -1 : 1, u = .45 + r() * .75; if (vn(z * .11 + k * 9, u * 3) < .55) continue; B.push([SC.mid(z) + k * u * SC.half(z), z, .8 + r() * .8, r()]); }
    for (let i = 0; i < 90; i++) { const k = r() < .5 ? -1 : 1; B.push([k * (24.6 + r() * 4.5), -57 + r() * 11, .6 + r() * .5, r()]); }
    SC.stones = A; rocks(o, A, h); grass(o, B, h);
    for (const [x, z, H, dn] of [[-25, 22, 8, 0], [23, 38, 7, 1], [-19, 52, 7.5, 1], [24, 66, 9, 0], [-24, 84, 8, 0], [14, 30, 6, 1], [30, 12, 6.5, 0], [-32, 9, 6, 1]]) o.at(x, z, x, (b, lod) => { if (lod < 3) tree(b, lod, Math.abs(Math.sin(x * 3.1 + z)), H, dn); }, { y: h(x, z), r: H, solid: false });
    // 堆在牆根的石頭：獸群踩著它翻上來（缺口底下）
    for (const q of SC.climb) o.at(q.x, WZ + D + 3.2, 0, (b, lod) => { if (lod === 3) return; const R = KP.rng(.41 + q.x * .001); for (let i = 0; i < (lod === 2 ? 7 : 16); i++) { const u = i / 16, w = 1.6 + u * 3.4; b.push((R() - .5) * w * 1.6, (1 - u) * 5.6 - .8, -1.6 + u * 5 * R(), R() * 6.28, 0, 0); stone(b, Math.max(lod, 1), 1.0 + R() * 1.1, R(), .7); b.pop(); } }, { y: 0, r: 8, solid: false });
  }
  if (spec.yard !== false) yardWall(o);
  fence1(s);
}
// 校場南邊：一道木柵與關著的後寨門（回去的路）
function yardWall(o) {
  const z = YD.z0 - .9; for (let i = -7; i <= 7; i++) { const x0 = i * 4.2; if (i === 0) continue; o.at(x0, z, 0, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, -.3, 0, 4.2, 3.6, .3); return; } if (SC.look.palisade) return SC.look.palisade(b, lod, i); const n = lod === 2 ? 5 : 10, R = KP.rng(Math.abs(i * .137) % 1); for (let k = 0; k < n; k++) { const x = -2.1 + (k + .5) * 4.2 / n, h = 3.1 + R() * .7, r = 2.1 / n * .98, t = .8 + R() * .3; b.mat(M.BARK, [.70 * t, .56 * t, .44 * t], 1).aux(0); b.seed(k * 41 & 255); b.lathe(x, 0, 0, [[r, -.4], [r * .94, h - .45], [0, h]], lod === 0 ? 7 : 5); } b.mat(M.WOOD, TC.dark); for (const y of [.8, 2.2]) b.beam([-2.1, y, .28], [2.1, y, .28], .13, .16); if (lod < 2) { b.beam([-1.2, 2.2, .3], [-1.2, 0, 1.7], .13, .13); b.mat(M.CLOTH, [.70, .58, .40]); for (const x of [-1.2, 0, 1.3]) b.box(x, 2.1, .26, .14, .26, .2, {}); } }, { r: 3.4 }); }
  o.at(0, z, 0, (b, lod) => { if (lod === 3) { b.mat(0); b.box(0, -.3, 0, 4.4, 4, .4); return; } b.mat(M.WOOD, TC.dark); for (const s of [-1, 1]) b.box(s * 2.25, -.4, 0, .42, 5.6, .42, { ch: .04 }); b.box(0, 4.3, 0, 5.8, .36, .4, { ch: .04, skip: 0 }); b.box(0, 3.72, 0, 4.4, .2, .24, { skip: 0 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { b.seed(i * 57 + s * 9 & 255).mat(M.PLANK, i & 1 ? [.60, .44, .33] : [.68, .50, .38]); b.box(s * (.22 + i * .41), .05, 0, .39, 3.6, .1, {}); } b.mat(M.IRON, [.9, .88, .9]); for (const s of [-1, 1]) for (const y of [.7, 2.9]) b.box(s * 1.06, y, .07, 2.0, .14, .05, { skip: 0 }); b.mat(M.WOOD, TC.dark); b.box(0, 1.7, .2, 3.4, .2, .18, { skip: 0 }); }, { r: 5 });
}

// 第 2 層：背後是關牆朝外的那一面，前面是彎彎曲曲的谷
function part2(o, spec) {
  const s = o.slot, cv = o.cv, W2 = spec.wall || -66, d = dist2(cv, s), h = (x, z) => { const q = cv.at(x + s.x, z + s.z); return lerp(q.h - s.y, SC.ground2(x, z), sst(-.5, 2.5, q.d)); }, put = (lx, lz, fn, y, yaw) => o.at(lx, lz + W2, yaw || 0, fn, { y: y || 0, r: 14 });
  XG.build(put, (lx, y, lz, l) => { if (lz > 0 || y > 11) o.lamp(Object.assign({ x: lx, y, z: lz + W2, R: 10, k: 1.1, h: .7, c: [1, .54, .22] }, l, { ck: 0, k: (l.k || 1.1) * .36 })); }, { out: 'front', shut: true, hw: HW, breach: SC.climb.map(q => q.x), field: false });
  // 牆頭一排火把：低畫質也看得到關上有人
  for (let i = -5; i <= 5; i++) if (i) o.lamp({ x: i * 7.2, y: TOP + 2.0, z: W2 + D - 1.2, R: 5, k: .7, h: .85, c: [1, .50, .20], b: 0 });
  const track = (x, z) => 1 - sst(-5.5, -1.2, cv.at(x + s.x, z + s.z).d + (vn(x * .21, z * .21 + 17) - .5) * 3), dirt = soil(track, bed);
  if (spec.valley !== false) { cliffs(o, { d, soil: dirt, zone: () => ONE, x0: -76, x1: 76, z0: -76, z1: 80, cell: 1.0, deep: 19, solid: true, top: 11, noSh: true, y1: 25, cap: (x, z) => 13 + 9 * vn(x * .045 + 2, z * .045 + 8) + 1.6 * vn(x * .2, z * .2) - 7 * sst(12, 18, d(x, z)) }); ground(o, { d, h, x0: -64, x1: 64, z0: -80, z1: 72, tint: dirt });
    const r = KP.rng(.5519), A = [], B = []; for (let i = 0; i < 2000; i++) { const x = (r() - .5) * 104, z = -56 + r() * 118, e = cv.at(x + s.x, z + s.z).d; if (e > -2.6 && e < 2.8 && r() < .20) A.push([x, z, e > -.3 ? Math.min(.3 + r() * r() * 2.9, .35 + (e + .3) * 1.25) : .16 + r() * r() * .22, r(), 0]); else if (e > -4.5 && e < 3 && r() < .5) A.push([x, z, .08 + r() * r() * .45, r(), 0]); else if (e > -7 && r() < .10) A.push([x, z, .06 + r() * .12, r(), 0]); else if (e > -5 && e < 1.5 && vn(x * .13, z * .13) > .42) B.push([x, z, .7 + r() * .8, r()]); }
    for (let i = 0; i < 420; i++) { const x = 17 + (r() - .5) * 36, z = -2 + (r() - .5) * 32, e = cv.at(x + s.x, z + s.z).d; if (bed(x, z) < .4 + r() * 2.8 && e < 1.5) A.push([x, z, .05 + r() * r() * (e > -.3 ? .5 : .17), r(), 0]); }
    rocks(o, A, h); grass(o, B, h); }
  const loops = MD.shell.trace(cv, 1.2); o.walls = loops; MD.shell.barrier(s, loops.map(L => ({ p: L.p })), o.F.pillars);
}
MD.shell.pass = (o, spec) => { try { (spec.part === 2 ? part2 : part1)(o, spec); } catch (e) { err('build', e); throw e; } };

// ================= 時刻：0 日落後一刻、1 月亮升上來、2 血月、3 天快亮 =================
const TIME = [
  { amb: [.80, .76, .82], sun: [.98, .70, .50], dir: [.52, .56, .62], hor: [.37, .25, .185], fog: .85, up: [.095, .125, .225], low: [.60, .33, .18], line: 1, moon: [1, .80, .52], mk: 0, glow: [.10, .06, .03] },
  { amb: [.72, .74, .96], sun: [.62, .60, .74], dir: [-.52, .60, .60], hor: [.150, .135, .180], fog: .75, up: [.022, .032, .075], low: [.17, .12, .16], line: .22, moon: [1, .66, .40], mk: .9, glow: [.20, .10, .06] },
  { amb: [.64, .65, .88], sun: [1.10, .64, .52], dir: [-.50, .60, .58], hor: [.175, .098, .115], fog: .72, up: [.066, .044, .100], low: [.25, .092, .092], line: 0, moon: [1, .30, .19], mk: 1, glow: [.25, .050, .034] },
  { amb: [.98, .98, 1.08], sun: [.98, .92, .88], dir: [-.42, .66, .62], hor: [.50, .49, .52], fog: .62, up: [.33, .41, .54], low: [.82, .68, .56], line: .55, moon: [.95, .96, 1], mk: .8, glow: [.12, .13, .16] }
];
const sky = SC.sky = { k: 0, goal: 0, sp: 1, on: true }, mixT = (() => { const o = {}; return k => { k = clamp(k, 0, 3); const i = Math.min(2, Math.floor(k)), f = k - i, A = TIME[i], B = TIME[i + 1]; for (const n in A) o[n] = Array.isArray(A[n]) ? A[n].map((v, j) => lerp(v, B[n][j], f)) : lerp(A[n], B[n], f); return o; }; })();
// 換時刻：mood(v, 秒)；秒 0 = 立刻。moodAt 給樓層用
SC.mood = (v, sec) => { if (v == null) return sky.k; sky.goal = clamp(v, 0, 3); if (!sec) sky.k = sky.goal; else sky.sp = Math.abs(sky.goal - sky.k) / sec; return sky.k; };
SC.moodAt = () => { const m = mixT(sky.k), q = typeof qName === 'string' && qName === 'low' ? 1.10 : 1; return { amb: m.amb.map(v => v * q), sun: m.sun, dir: m.dir, hor: m.hor, fog: m.fog, mist: m.hor.map(v => v * 1.25 + .02), dark: 1 }; };
XX.reg('tick', function scSky(dt) { if (sky.k !== sky.goal) sky.k = sky.k < sky.goal ? Math.min(sky.goal, sky.k + dt * sky.sp) : Math.max(sky.goal, sky.k - dt * sky.sp); });
// 月亮：跟著時刻從谷口右邊的山後升起來（樓層方向，+z 是谷口）
SC.moonDir = () => { const e = sky.k <= 0 ? -.12 : lerp(-.12, .33, sst(0, 1.4, sky.k)) + .07 * sst(1.4, 3, sky.k), a = -.17, c = Math.cos(e); return [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c]; };

const SVS = `uniform mat4 uInvVP;out vec3 vD;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;vec4 w=uInvVP*vec4(p,1.,1.);vD=w.xyz/w.w-uCam;gl_Position=vec4(p,.999999,1.);}`;
const SFS = `in vec3 vD;uniform vec3 uMo,uUp,uLow,uMc,uGl,uHz;uniform vec4 uP;out vec4 o;
float fb(vec2 p){return vnoise(p)*.52+vnoise(p*2.1+7.)*.27+vnoise(p*4.3+3.)*.14+vnoise(p*8.9)*.07;}
void main(){vec3 d=normalize(vD);float e=max(d.y,0.);vec2 a=d.xz/max(length(d.xz),1e-4);float w=pow(max(a.y*.5+.5,0.),2.2);
 vec3 c=mix(uLow*mix(.42,1.,w),uUp,smoothstep(0.,.62,pow(e,.62)));
 c+=vec3(1.05,.42,.10)*uP.x*w*w*(exp(-pow((e-.06)/.055,2.))*.7+exp(-pow((e-.17)/.13,2.))*.42);
 float m=dot(d,uMo),mk=uP.y;c+=uGl*mk*(pow(max(m,0.),7.)*.8+pow(max(m,0.),60.)*1.3+pow(max(m,0.),900.)*1.2);
 if(e>.02){vec2 g=d.xz/(e+.35)*150.,gi=floor(g);float s=fract(sin(dot(gi,vec2(12.99,78.23)))*43758.55),s2=fract(s*917.);g=fract(g)-.5-vec2(s2-.5,fract(s*331.)-.5)*.5;c+=vec3(.62,.66,.78)*step(.9955,s)*(.25+.75*s2*s2)*exp(-dot(g,g)*42.)*smoothstep(.08,.35,e)*uP.z*(1.-smoothstep(.5,.95,m)*mk);}
 vec2 q=d.xz/(e+.22);float cl=fb(q*vec2(.55,1.25)+vec2(uTime*.004,uTime*.0016)),st=fb(vec2(q.x*.42+q.y*.2,q.y*2.6)+21.);
 float cv=smoothstep(.50,.80,cl*.62+st*.42)*smoothstep(.015,.12,e)*(1.-.55*smoothstep(.5,.95,e));
 vec3 cc=mix(uLow*mix(.55,1.5,w)+uGl*.35,uUp*1.8,smoothstep(.0,.55,e))+vec3(1.,.40,.13)*uP.x*w*.42*exp(-e*5.)+uGl*mk*pow(max(m,0.),10.)*1.6;
 float ds=smoothstep(.99872,.99886,m);
 if(ds>0.&&mk>.01){vec3 u=normalize(cross(uMo,vec3(0.,1.,0.))),v=cross(u,uMo);vec2 k=vec2(dot(d,u),dot(d,v))/.0492;float r=dot(k,k),n=fb(k*2.3+4.),n2=vnoise(k*7.+2.);vec3 s=uMc*(1.05-.34*smoothstep(.42,.66,n)-.10*n2)*(1.-.26*r*r);c=mix(c,s*1.12,ds*smoothstep(0.,.25,mk));}
 c=mix(c,cc,cv*.86);
 float az=atan(a.x,a.y);
 float h1=.050+.110*vnoise(vec2(az*2.6+7.,1.))+.030*vnoise(vec2(az*9.,2.))+.010*vnoise(vec2(az*34.,2.));if(e<h1)c=mix(mix(uHz,uUp,.30)*.80,uHz*1.12,smoothstep(h1,0.,e));
 float h2=.022+.070*vnoise(vec2(az*4.3+31.,5.))+.020*vnoise(vec2(az*17.,3.))+.008*vnoise(vec2(az*61.,3.));if(e<h2)c=mix(mix(uHz,uUp,.18)*.52,uHz,smoothstep(h2*.9,0.,e));
 c=mix(c,uHz*1.04,smoothstep(.36,.06,e)*smoothstep(.62,.12,w)*.94);
 c=mix(c,uHz*1.08,exp(-e*26.)*.72);if(d.y<0.)c=uHz*1.02;
 o=vec4(c,1.);}`;
let ps = null, va = null, bad = false;
const make = () => { if (!ps && !bad) try { ps = program(SVS, SFS, 'passSky'); va = gl.createVertexArray(); } catch (e) { bad = true; err('sky', e); } return ps; };
function skyDraw() {
  const s = MD.live, q = s && s.fl && s.fl.shell; if (!q || q.kind !== 'pass' || q.sky === false || !make()) return; const m = mixT(sky.k);
  gl.useProgram(ps); setCommon(ps); gl.uniformMatrix4fv(ps.u('uInvVP'), false, invVP); const v = (n, a) => gl.uniform3f(ps.u(n), a[0], a[1], a[2]); v('uMo', SC.moonDir()); v('uUp', m.up); v('uLow', m.low); v('uMc', m.moon); v('uGl', m.glow); v('uHz', m.hor); gl.uniform4f(ps.u('uP'), m.line, m.mk, 1 - sst(.2, 1, Math.max(m.up[2] * 4, 0)), 0);
  gl.disable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(va); gl.drawArrays(gl.TRIANGLES, 0, 3); stats.draws++; gl.bindVertexArray(null); gl.depthMask(true);
}
skyDraw.label = 'modi:passSky'; skyDraw.modi = true; XX.onReady(() => XX.draw.push(skyDraw), 'modi:pass'); MD.shell.pass.warm = make;
