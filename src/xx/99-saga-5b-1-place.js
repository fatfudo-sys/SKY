// 99-saga-5b-1-place.js — 三件小事用的地方：雲封崖（松下的青苔石階、界碑、石坪、黑崖上兩扇結霜的石門）、後山腳的另一塊界碑、東崖看雲的石台。
//   靜態件走 XX.qzKit（三級細節、碰撞、陰影都由它管），會變的（落葉堆、碗）走 XX.rsite.mover。故事在 99-saga-5b-3-tales.js。
//   API XX.fengya { D 門心, at(lx, ly, lz) → 世界座標, heaps:[落葉堆], bowl, bowl2, sweep(i), reset() }；區域座標：+z 朝外（世界 +x，雲海），+x 朝南（世界 −z）
const XX = window.XX, K = XX && XX.qzKit, SK = XX && XX.interior && XX.interior.home !== null && XX.home && XX.home.sect, G = XX && XX.saga; if (!K || !K.add || !SK || !SK.facets || !G || !G.dsl) return;
const { M, parts: P } = K, Kt = XX.interior.kit, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const { n2, fb, facets } = SK, leaf = Kt.farm.leaf, rng = P.rng, LOWR = () => typeof qName === 'string' && qName === 'low';
const D = { x: 216.9, y: 177.75, z: 126 }, YAW = PI / 2, W = (lx, lz) => [D.x + lz, D.z - lx], gnd = (lx, lz) => { const p = W(lx, lz); return hAt(p[0], p[1]) - D.y; };
const add = (lx, lz, fn, o) => { const p = W(lx, lz); return K.add(Object.assign({ x: p[0], z: p[1], k: 'fengya', fn(b, lod) { b.push(D.x, D.y, D.z, YAW); fn(b, lod); b.pop(); } }, o)); };
const DARK = [.66, .70, .74], BLUE = [.72, .82, .88], WORN = [.92, .93, .88], MOSS = [.44, .54, .26], ICE = [.50, .64, .74], DEAD = [[.46, .30, .13], [.40, .24, .10], [.52, .38, .17], [.34, .23, .12]], VINE = [.44, .35, .26];
const F = XX.fengya = { D, at: (lx, ly, lz) => { const p = W(lx, lz); return { x: p[0], y: D.y + (ly || 0), z: p[1] }; }, heaps: [], bowl: null, bowl2: null };

// ═══════════════ 1. 黑崖：往上三丈多，門的四周平下來，兩頭與原來的山壁接上 ═══════════════
const S0 = -11, S1 = 14, DW = 2.35, DH = 6.5;
const foot = s => (s < -4 ? (-s - 4) * .62 : s > 4 ? -(s - 4) * .42 : 0), high = s => lerp(9.5, 14.5, sst(12, 0, Math.abs(s - 1))) + (n2(s * .5, 3) - .5) * 2.4;
const face = (s, y) => {                       // 崖面往外突出多少
  const h = high(s), rib = Math.pow(1 - Math.abs(n2(s * .42 + 3, y * .07 + 1) * 2 - 1), 1.5), led = (sst(.0, .22, (y / h + n2(s * .3, 7) * .18) % .31 / .31) - .5) * .5;
  let q = (rib - .4) * 1.7 + (fb(s * .62 + 9, y * .4) - .5) * 1.7 + led - y * .05 + (n2(s * 1.9, y * 2.3) - .5) * .32;
  const near = Math.max(Math.abs(s) - DW - .55, y - DH - .5), k = sst(-.1, 2.1, near); q = lerp(.12, q, k); if (near < 0) q = -1.25; return foot(s) + q;
};
add(1, 0, (b, lod) => {
  const st = [.40, .62, 1.0, 1.7][lod], nu = Math.ceil((S1 - S0) / st), R = [26, 17, 10, 6][lod], B = lod < 2 ? 6 : 3, g = [];
  for (let j = 0; j <= R + B; j++) for (let i = 0; i <= nu; i++) { const s = lerp(S0, S1, i / nu), h = high(s); if (j <= R) { const y = -2.6 + (h + 2.6) * j / R; g.push([s, y + (n2(s * 1.3, j * .7) - .5) * .22 * (Math.abs(s) > 4 ? 1 : 0), face(s, Math.max(0, y))]); } else { const t = (j - R) / B; g.push([s, h + sin(t * 2.4) * 1.3 + (fb(s * .4, t * 3) - .5) * 1.6 * t, face(s, h) - t * 8.5]); } }
  facets(b, g, nu, R + B, { mix: 1, tint: DARK, moss: .8, grassAt: .84, ao: (u, v) => { const s = lerp(S0, S1, u); return clamp(.55 + v * .8, .55, 1) * (Math.abs(s) < DW + 1.2 && v < .5 ? .72 : 1); } });
}, { solid: true });

// ═══════════════ 2. 門：石框、兩扇青石、淺淺的雲紋；門上沒有環 ═══════════════
const swirl = (b, x, y, z, r, dir, n, w) => { let p = null; for (let i = 0; i <= n; i++) { const t = i / n, a = dir * t * 4.6 + .6, q = r * (1 - t * .82), e = [x + cos(a) * q, y + sin(a) * q * .8, z]; if (p) b.pole(p, e, w * (1 - t * .4), w * (1 - t * .5), 5, 0, .95); p = e; } };
add(0, .4, (b, lod) => {
  const f = lod < 2; b.mat(M.ASHLAR, DARK, .96).aux(1);
  for (const s of [-1, 1]) { let y = -.6; while (y < DH - .05) { const h = lod > 1 ? DH + .6 : Math.min(1.05 + n2(y, s * 3 + 5) * .5, DH - y); b.mat(M.ASHLAR, DARK, .86 + n2(y * 3, s) * .22).aux(1); b.box(s * (DW + .42), y, -.38, .88 + (n2(y, s) - .5) * .1, h - (f ? .012 : 0), 1.5, { ch: f ? .05 : 0, a0: .8 }); y += h; } }
  b.mat(M.ASHLAR, DARK, 1.0).aux(1); b.box(0, DH, -.34, DW * 2 + 2.5, .95, 1.72, { ch: f ? .07 : 0, skip: 0 }); if (f) { b.mat(M.ASHLAR, DARK, .9).aux(1); b.box(0, DH + .95, -.44, DW * 2 + 1.5, .30, 1.4, { ch: .05, skip: 0 }); }
  b.mat(M.ASHLAR, WORN, .86).aux(1); b.box(0, -.5, .10, DW * 2 + .3, .64, 1.3, { ch: f ? .04 : 0 });      // 門檻，被站得中間低下去
  for (const s of [-1, 1]) {
    const x = s * (DW / 2 + .008), w = DW - .03; b.mat(M.STONE, BLUE, .86).seed(40 + s); b.box(x, .12, -.74, w, DH - .10, .34, { ch: f ? .03 : 0, a0: .72, a1: .9 }); if (!f) continue;
    b.mat(M.STONE, BLUE, .99); const z = -.55; for (const [X, Y, ww, h] of [[0, .26, w - .22, .20], [0, DH - .36, w - .22, .20], [-w / 2 + .20, .46, .18, DH - .82], [w / 2 - .20, .46, .18, DH - .82], [0, 2.30, w - .58, .13], [0, 4.30, w - .58, .13]]) b.box(x + X, Y, z, ww, h, .085, { ch: .02, skip: 0, a0: .9 });
    if (lod) continue; b.mat(M.STONE, BLUE, 1.22); for (const [X, Y, r, d] of [[-.38, 1.30, .46, 1], [.42, 1.62, .32, -1], [.34, 1.0, .25, 1], [.10, 3.42, .55, -1], [-.55, 2.92, .27, 1], [.56, 2.86, .24, -1], [-.30, 5.10, .42, 1], [.46, 5.42, .30, -1], [.40, 4.72, .20, 1]]) swirl(b, x + X * s, Y, z + .02, r, d * s, 22, .050);
  }
}, { solid: true });
// 霜殼：門縫、門腳最厚，往中間薄下去；一層一層，邊上翹起來
const FR = (x, y) => { const e = Math.min(1, Math.abs(x) * 1.1), low = sst(2.6, 0, y), side = sst(1.5, 2.3, Math.abs(x)), top = sst(5.1, 6.4, y); return .52 * (1 - e) + .62 * low + .46 * side + .44 * top + (fb(x * 1.1 + 4, y * .8) - .5) * 1.5 + (n2(x * 5, y * 4) - .5) * .30; };
add(0, .2, (b, lod) => {
  if (lod === 3) return; const st = [.115, .21, .42][lod], nx = Math.round(DW * 2 / st), ny = Math.round((DH - .1) / st), V = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = lerp(-DW, DW, i / nx), y = lerp(.10, DH, j / ny), v = FR(x, y), t = clamp((v - .30) * 1.7, 0, 1); const pan = Math.abs(Math.abs(x) - DW / 2) > DW / 2 - .30 || y > DH - .36 || y < .46 || Math.abs(y - 2.36) < .08 || Math.abs(y - 4.36) < .08; V.push([x, y, (pan ? -.505 : -.555) + (v - .33) * .16 * (v < .33 ? 1.4 : 1) + t * (n2(x * 7, y * 7) - .5) * .035, v, t]); }
  const at = (i, j) => V[j * (nx + 1) + i], idx = new Map(), vx = (i, j) => { const k = j * (nx + 1) + i; if (idx.has(k)) return idx.get(k); const p = V[k], l = at(Math.max(0, i - 1), j), r = at(Math.min(nx, i + 1), j), d = at(i, Math.max(0, j - 1)), u = at(i, Math.min(ny, j + 1)); let X = -(r[2] - l[2]) / (r[0] - l[0]), Y = -(u[2] - d[2]) / (u[1] - d[1]); const q = hyp(X, Y, 1); b.mat(M.PLASTER, [lerp(.66, .84, p[4]), lerp(.78, .92, p[4]), lerp(.86, .98, p[4])], .78 + p[4] * .16 + n2(p[0] * 3, p[1] * 3) * .16); const o = b.V(p[0], p[1], p[2], X / q, Y / q, 1 / q, 1, 0, 0, p[0], p[1]); idx.set(k, o); return o; };
  b.need((nx + 1) * (ny + 1), nx * ny * 6); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if ( Math.max(c[0][3], c[1][3], c[2][3], c[3][3]) < .22) continue; b.Q(vx(i, j), vx(i + 1, j), vx(i + 1, j + 1), vx(i, j + 1)); }
  // 冰棱：門楣下一排，崖上幾處
  const r = rng(.37), n = lod ? 22 : 40; for (let i = 0; i < n; i++) { const on = i < n * .62, x = on ? lerp(-DW - .7, DW + .7, r()) : lerp(-7.5, 10, r()), y = on ? DH + .02 : lerp(6.2, 10.2, r()), l = (on ? .22 + Math.pow(r(), 2.4) * 1.25 : .5 + r() * 1.3), z = on ? .30 + r() * .18 : face(x, y) + .02; if (!on && Math.abs(x) < 3.6) continue; b.mat(M.CERAMIC, ICE, .92 + r() * .14); const w = .028 + l * .042, q = r(); b.pole([x, y + .05, z], [x + (q - .5) * .03, y - l * .55, z], w, w * .55, lod ? 4 : 6, 0, 1); b.pole([x + (q - .5) * .03, y - l * .55, z], [x, y - l, z], w * .55, .002, lod ? 4 : 6, 0, 1); }
}, { solid: false, noSh: 1 });
// 枯藤：從崖上垂下來，有兩根橫過門扇
add(1, .4, (b, lod) => {
  if (lod === 3) return; const r = rng(.71), n = [30, 18, 8][lod]; for (let i = 0; i < n; i++) {
    const cross = i < 3, x0 = cross ? [-2.1, 1.7, 2.5][i] : (r() < .5 ? -1 : 1) * lerp(2.7, 9.5, Math.pow(r(), 1.3)), y0 = cross ? DH + 1.1 : lerp(7.5, 11, r()), L = cross ? 4.6 + i : lerp(3.4, 8.2, r()), m = lod ? 7 : 13, w = .016 + r() * .026; let p = null, x = x0;
    for (let j = 0; j <= m; j++) { const t = j / m, y = y0 - L * t; x += (n2(i * 7.1, t * 5) - .5) * (cross ? .34 : .22) * (13 / m); const over = Math.abs(x) < DW + 1.2, z = over ? (y > DH - .2 ? .58 : lerp(.55, -.36, sst(DH - .2, DH - 2.4, y))) + sin(t * 7 + i) * .05 : face(x, Math.max(0, y)) + .10 + sin(t * 9 + i) * .05, q = [x, y, z]; if (y < .1) break; if (p) { b.mat(M.BARK, VINE, .8 + r() * .3); b.pole(p, q, w * (1 - t * .6) + .003, w * (1 - (t + 1 / m) * .6) + .003, lod ? 3 : 5, 0, .9); if (lod < 2 && r() < .55) leaf(b, q, r() * TAU, -.9 - r() * .5, .10 + r() * .07, .07, DEAD[r() * 4 | 0], 26); if (!lod && r() < .4) b.pole(q, [q[0] + (r() - .5) * .5, q[1] - .2 - r() * .35, q[2] + r() * .16], .008, .003, 3, 0, .9); } p = q; }
  }
}, { solid: false });

// ═══════════════ 3. 石坪：不方正的舊石板，外緣直接落在草坡上 ═══════════════
const inT = (x, z) => { const u = (x - .6) / 7.6, v = (z - .4) / 8.4; return z > -3.4 && Math.pow(Math.abs(u), 3.2) + Math.pow(Math.max(0, v), 3.2) < 1 && z > foot(x) - 1.6; };
for (const [x0, x1] of [[-8, -2.4], [-2.4, 2.8], [2.8, 9]]) add((x0 + x1) / 2, 4, (b, lod) => {
  const c = [1.02, 1.02, 1.3, 1.9][lod]; for (let z = -3.2; z < 9; z += c) { let x = -8.2 + (Math.round(z / c) & 1 ? .4 : 0) * c; while (x < 9) { const r = rng((x * 3.7 + z * 11.3 + 90) % 1), w = c * (lod > 1 ? 1 : .8 + r() * .55), X = x + w / 2, Z = z + c / 2; x += w; if (X < x0 || X >= x1 || !inT(X, Z)) continue;
    const edge = !inT(X + c, Z) || !inT(X - c, Z) || !inT(X, Z + c), g = edge ? Math.min(gnd(X, Z + 1), gnd(X, Z), gnd(X + 1, Z)) - .5 : -.45, ms = clamp(fb(X * .5 + 3, Z * .5) * 1.5 - .42 + (edge ? .22 : 0), 0, .8) * sst(-.4, 2.2, Z), ho = sst(1.9, .2, hyp(X * .7, Z - 1.6)) * .03; b.mat(M.ASHLAR, [lerp(WORN[0], MOSS[0], ms), lerp(WORN[1], MOSS[1], ms), lerp(WORN[2], MOSS[2], ms)], .72 + r() * .22).aux(1); b.seed(r() * 255); b.box(X, g, Z, w - (lod > 1 ? 0 : .035), -g - ho + (r() - .5) * .022, c - (lod > 1 ? 0 : .035), { ch: lod ? 0 : .025, a0: .5 }); } }
}, { solid: true });
// 坪上的東西：放碗的平石、一塊人坐的矮石、門前兩個淺淺的膝印、霜花
add(1.75, 2.0, (b, lod) => { b.mat(M.ASHLAR, WORN, .92).aux(1); b.tbox(1.75, -.1, 2.0, .98, .66, .84, .54, .50, {}); if (lod > 1) return; b.mat(M.ASHLAR, WORN, 1.0).aux(1); b.box(1.75, .39, 2.0, 1.06, .10, .74, { ch: .03, skip: 0 }); }, { solid: true });
add(-3.6, 5.6, (b, lod) => { const r = rng(.44); SK.stone(b, -3.6, .16, 5.6, .66, r, lod, WORN); SK.stone(b, 4.9, .1, 7.2, .8, r, lod, DARK); SK.stone(b, 5.7, .0, 6.7, .42, r, lod, DARK); SK.stone(b, -6.2, .2, 2.4, .9, r, lod, DARK); }, { solid: true });
add(0, 2, (b, lod) => { if (lod > 1) return; const r = rng(.9); for (let i = 0; i < 150; i++) { const x = (r() - .5) * 7, z = .8 + Math.pow(r(), 1.8) * 3.4, w = .025 + r() * r() * .17 * (1 - z / 5), n = 11, i0 = b.nv; if (!inT(x, z)) continue; b.mat(M.PLASTER, [.58, .67, .66], .82 + r() * .14); b.need(n + 1, n * 3); b.V(x, .016, z, 0, 1, 0, 1, 0, 0, 0, 0); for (let k = 0; k < n; k++) { const a = k / n * TAU, q = w * (.72 + r() * .4); b.V(x + cos(a) * q, .006, z + sin(a) * q, cos(a) * .2, .97, sin(a) * .2, 1, 0, 0, x, z); } for (let k = 0; k < n; k++) b.T(i0, i0 + 1 + (k + 1) % n, i0 + 1 + k); } }, { solid: false, noSh: 1 });

// ═══════════════ 4. 石階與松下的路 ═══════════════
const SX = z => 6.0 + sin(z * .42) * .42, STN = 36, stepAt = i => ({ x: 7.4 + i * .385, z: SX(i * .385), y: -.02 - i * .273 });      // 沿 +x（南）往下
F.stair = i => { const q = stepAt(i); return F.at(q.x, q.y, q.z); };
for (let k = 0; k < STN; k += 10) add(stepAt(k + 5).x, 6, (b, lod) => { for (let i = k; i < Math.min(STN, k + 10); i++) { const q = stepAt(i), r = rng((i * .137 + .21) % 1), ms = clamp(n2(i * .6, 2) * 1.2 - .12, 0, .85), w = 2.3 + r() * .34; b.mat(M.ASHLAR, [lerp(WORN[0], MOSS[0], ms), lerp(WORN[1], MOSS[1], ms), lerp(WORN[2], MOSS[2], ms)], .70 + r() * .22).aux(1).seed(r() * 255); b.push(q.x, q.y - .8, q.z, (r() - .5) * .07 + PI / 2); if (lod < 2 && r() < .5) { const m = lerp(-.3, .3, r()); b.box((-w / 2 + m) / 2, 0, 0, w / 2 + m - .03, .8, .50, { ch: lod ? 0 : .03, a0: .45 }); b.box((w / 2 + m) / 2, 0, 0, w / 2 - m - .02, .785, .50, { ch: lod ? 0 : .03, a0: .45 }); } else b.box(0, 0, 0, w, .8, .50, { ch: lod ? 0 : .03, a0: .45 }); b.pop(); if (lod < 2) for (const s of [-1, 1]) if (r() < .62) SK.stone(b, q.x + (r() - .5) * .2, gnd(q.x, q.z + s * 1.5) + .02, q.z + s * (1.42 + r() * .25), .22 + r() * .26, r, lod, r() < .5 ? DARK : WORN); if (lod < 1 && r() < .5) SK.fern(b, q.x, gnd(q.x, q.z + 1.8) - .02, q.z + (r() < .5 ? -1 : 1) * 1.85, .42 + r() * .3, r, lod); } }, { solid: true });
const PATH = [[172, 82], [184, 88.5], [197, 91], [208, 94], [216, 99], [222.3, 104.2]];      // 世界座標：從草坡走進松林
{ const L = []; for (let i = 0; i < PATH.length - 1; i++) { const a = PATH[i], c = PATH[i + 1], l = hyp(c[0] - a[0], c[1] - a[1]), n = Math.round(l / 1.0); for (let k = 0; k < n; k++) L.push([lerp(a[0], c[0], k / n) + sin(L.length * .5) * .38, lerp(a[1], c[1], k / n) + sin(L.length * .33 + 1) * .38]); } F.path = L;
  for (let i = 0; i < L.length; i += 9) { const T = L.slice(i, i + 9), m = T[T.length >> 1]; K.add({ x: m[0], z: m[1], k: 'fengya', solid: false, noSh: 1, fn(b, lod) { if (lod === 3) return; T.forEach((q, j) => { const r = rng(((i + j) * .173 + .05) % 1), far = i + j < 12; if (far && r() < .4) return; const w = .36 + r() * .22, x = q[0], z = q[1], y = hAt(x, z), gx = (hAt(x + .4, z) - hAt(x - .4, z)) / .8, gz = (hAt(x, z + .4) - hAt(x, z - .4)) / .8, n = 8, a0 = r() * 6, ms = clamp(r() * 1.1 - .1, 0, .9), i0 = b.nv, R = []; b.mat(M.ASHLAR, [lerp(WORN[0], MOSS[0], ms), lerp(WORN[1], MOSS[1], ms), lerp(WORN[2], MOSS[2], ms)], .66 + r() * .2).aux(1); b.need(n * 2 + 1, n * 9); const P3 = (a, k, h) => { const X = cos(a) * w * k * 1.15, Z = sin(a) * w * k; return [x + X, y + gx * X + gz * Z + h, z + Z]; };
      b.V(x, y + .085, z, -gx, 1, -gz, 1, 0, 0, x, z); for (let k = 0; k < n; k++) R.push(.8 + r() * .36); for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, p = P3(a, R[k], .075); b.V(p[0], p[1], p[2], -gx + cos(a) * .25, 1, -gz + sin(a) * .25, 1, 0, 0, p[0], p[2]); } for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, p = P3(a, R[k] * 1.1, -.12); b.V(p[0], p[1], p[2], cos(a), .2, sin(a), 0, 1, 0, a, 0); } for (let k = 0; k < n; k++) { const e = (k + 1) % n; b.T(i0, i0 + 1 + e, i0 + 1 + k); b.Q(i0 + 1 + k, i0 + 1 + e, i0 + 1 + n + e, i0 + 1 + n + k); }
      if (!lod && !far) for (let k = 0; k < 5; k++) { const a = r() * TAU, d = .4 + r() * 1.0, X = x + cos(a) * d, Z = z + sin(a) * d; leaf(b, [X, hAt(X, Z) + .06, Z], r() * TAU, .12, .12 + r() * .08, .08, DEAD[r() * 4 | 0], 0); } }); } }); } }

// ═══════════════ 5. 界碑、碑腳的平石 ═══════════════
const stele = (x, z, yaw) => { const y = hAt(x, z); K.add({ x, z, k: 'fengya', fn(b, lod, _) { const r = rng(.53); b.push(x, y, z, yaw, -.05, .035); b.mat(M.ROCK, [.94, .96, .92]).aux(0); if (lod > 1) b.tbox(0, -.4, 0, .92, .36, .70, .24, 1.9); else P.surf(b, (s, t) => { const a = s * TAU, w = lerp(1, .80, t * t) * (1 + .05 * sin(a * 3 + 1) + .05 * sin(a * 5 + t * 6)), k = Math.min(1, (1 - t) * 6.5); return [cos(a) * .48 * w * k, -.4 + t * 2.0 + sin(a * 2) * .03, sin(a) * .185 * w * k, a * .45, t * 1.9]; }, lod ? 12 : 26, lod ? 9 : 18, true);
  if (lod < 2) { b.mat(M.CERAMIC, [.34, .10, .07]); const o = { }; Kt.text(b, '止', 0, 1.13, .205, .42, o); Kt.text(b, '步', 0, .66, .215, .42, o); for (let i = 0; i < 9; i++) { const a = r() * TAU; SK.stone(b, cos(a) * .62, -.06, sin(a) * .42, .12 + r() * .15, r, lod, r() < .5 ? DARK : WORN); } for (let i = 0; i < 4; i++) SK.fern(b, cos(i * 1.7 + 2) * .8, -.05, sin(i * 1.7 + 2) * .6 - .1, .38 + r() * .2, r, lod); } b.pop(); } }); return { x, y, z }; };
F.stele = stele(213.4, 101.3, -2.25); F.stele2 = stele(2.6, 152.2, PI + .3);
{ const x = 215.2, z = 102.9, y = hAt(x, z); F.rest = { x, y: y + .30, z }; K.add({ x, z, k: 'fengya', fn(b, lod) { b.push(x, y, z, .5); b.mat(M.ASHLAR, WORN, .88).aux(1); b.box(0, -.3, 0, .80, .60, .58, { ch: lod ? 0 : .06 }); b.pop(); } }); }

// ═══════════════ 6. 東崖看雲的石台 ═══════════════
const V = F.view = { x: 246.8, z: 98.2, y: 167.05 };
K.add({ x: V.x, z: V.z, k: 'fengya', fn(b, lod) { const r = rng(.61); b.push(V.x, V.y, V.z, PI / 2); const c = lod > 1 ? 1.6 : 1.05; for (let i = -2; i <= 2; i++) for (let j = -3; j <= 2; j++) { const x = i * c * (lod > 1 ? .66 : 1) + (j & 1 ? .24 : 0), z = j * c * (lod > 1 ? .66 : 1); if (hyp(x / 2.5, (z + .4) / 3.3) > 1) continue; b.mat(M.ASHLAR, r() < .4 ? [.78, .84, .62] : WORN, .74 + r() * .2).aux(1).seed(r() * 255); b.box(x, -2.2, z, c - .04, 2.2 + (r() - .5) * .03, c - .04, { ch: lod ? 0 : .03, a0: .5 }); }
  if (lod < 3) { SK.stone(b, -1.9, .12, -1.5, .52, r, lod, WORN); SK.stone(b, 2.3, .2, -.6, .7, r, lod, DARK); b.mat(M.ASHLAR, WORN, .9).aux(1); b.box(.9, 0, -1.3, 1.15, .42, .56, { ch: lod ? 0 : .06 }); } b.pop(); } });
if (K.space) { K.space(218, 172, 112); }

// ═══════════════ 7. 會變的：石階上的五堆落葉、門前的碗、碑後的舊碗 ═══════════════
const RV = XX.rsite; if (RV && RV.mover) {
  const pile = sd => b => { const r = rng(sd); b.mat(M.SOIL, [.24, .17, .09]).aux(0); b.lathe(0, 0, 0, [[.62, -.05], [.50, .05], [.26, .13], [0, .17]], 10); for (let i = 0; i < 210; i++) { const a = r() * TAU, d = Math.pow(r(), .85) * .95, h = Math.max(0, .19 - d * .215) + r() * .035; leaf(b, [cos(a) * d, h + .015, sin(a) * d], r() * TAU, (r() - .3) * .9, .13 + r() * .09, .085, DEAD[r() * 4 | 0], 0); } for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * .7, l = .10 + r() * .10; b.mat(M.STRAW, [.62, .46, .22]); b.pole([cos(a) * d, .16 - d * .2 + .03, sin(a) * d], [cos(a) * d + (r() - .5) * l * 2, .18 - d * .2 + .03, sin(a) * d + (r() - .5) * l * 2], .003, .002, 3, 0); } };      // 松針與葉
  for (const [i, s] of [2, 8, 14, 20, 26].entries()) { const q = stepAt(s), p = F.at(q.x, q.y + .01, q.z + (i & 1 ? .32 : -.3)); F.heaps.push(RV.mover({ x: p.x, y: p.y, z: p.z, yaw: i * 1.3, r: 1.2, far: 60, solid: false, pit: 0, build: pile(.13 + i * .17) })); }
  const bowl = up => b => { b.mat(M.CERAMIC, [.93, .92, .86]); b.push(0, up ? .095 : 0, 0, 0, up ? PI : 0); b.lathe(0, 0, 0, [[0, .012], [.040, .012], [.042, 0], [.050, 0], [.050, .014], [.082, .040], [.104, .078], [.110, .098], [.106, .099], [.098, .078], [.074, .042], [.030, .024], [0, .022]], 22); b.mat(M.CERAMIC, [.28, .42, .56]); b.lathe(0, .070, 0, [[.1022, 0], [.1052, .008]], 22); b.pop(); if (!up) { const r = rng(.3); b.mat(M.CERAMIC, [1.05, 1.03, .96]); b.lathe(0, .078, 0, [[.092, 0], [.080, .022], [.050, .042], [0, .050]], 14); for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .088, h = .128 - d * d * 5.4; b.lump(cos(a) * d, h, sin(a) * d, .0075, .0045, .0045, 4, 3, .1, r); } } };
  { const p = F.at(1.75, .492, 2.0); F.bowl = RV.mover({ x: p.x, y: p.y, z: p.z, r: .3, far: 40, solid: false, hide: true, build: bowl(false) }); F.bowl1 = RV.mover({ x: p.x, y: p.y, z: p.z, r: .3, far: 40, solid: false, hide: true, build: bowl(true) }); F.bowl2 = RV.mover({ x: F.rest.x + .1, y: F.rest.y, z: F.rest.z, r: .3, far: 40, solid: false, hide: true, build: bowl(true) }); }
}

// ═══════════════ 8. 讓路：石階、石坪、石台上原來的樹與石頭挪走 ═══════════════
XX.onReady(() => {
  const onRoad = (x, z) => { const lx = D.z - z, lz = x - D.x; if (lx > -8.5 && lx < 9.5 && lz > -2 && lz < 9.6) return true; if (lx > 7 && lx < 22.7 && Math.abs(lz - SX(lx - 7.4)) < 2.6) return true; if (hyp(x - V.x, z - V.z) < 4.2 || hyp(x - F.stele.x, z - F.stele.z) < 1.8 || hyp(x - F.stele2.x, z - F.stele2.z) < 1.8) return true; return F.path.some(p => hyp(p[0] - x, p[1] - z) < 1.7); };
  if (typeof trees !== 'undefined') for (let i = trees.length - 1; i >= 0; i--) if (onRoad(trees[i].x, trees[i].z)) trees.splice(i, 1);
}, 'fengya:trees');

// ═══════════════ 9. 人物與任務點也要站在石坪上：主角的碰撞由 12-solid 依網格算，其他人只認得 XX.groundFns 與 XX.colliders ═══════════════
XX.groundFns.push(function fengyaGround(x, z) {
  if (x < 212 || x > 252 || z < 94 || z > 136) return null; const lx = D.z - z, lz = x - D.x;
  if (inT(lx, lz)) return D.y; if (lx > 7.1 && lx < 7.4 + STN * .385 && Math.abs(lz - SX(lx - 7.4)) < 1.25) { const i = clamp(Math.round((lx - 7.4) / .385), 0, STN - 1); return D.y + stepAt(i).y; }
  if (hyp((V.z - z) / 2.5, (x - V.x + .4) / 3.3) < .92) return V.y; return null;
});
for (const [lx, lz, hw, hd] of [[0, -1.0, 3.2, .5], [-7.4, .4, 3.6, 1.0], [8.6, -2.6, 5.4, 1.0]]) { const p = W(lx, lz); XX.colliders.push({ x: p[0], z: p[1], hw, hd, yaw: YAW + (lx < 0 && lx > -9 && lx !== 0 ? .55 : lx > 0 ? -.38 : 0), bot: D.y - 4, top: D.y + 9, fengya: 1 }); }
for (const q of [F.stele, F.stele2]) XX.colliders.push({ x: q.x, z: q.z, r: .5, bot: q.y - 1, top: q.y + 1.6, fengya: 1 });

// 地點（座標固定，所以存檔、地圖記號都認得）
Object.assign(G.places, { fengmouth: { n: '東崖松徑口', w: [216.2, 101.6] }, fengdoor: { n: '雲封崖', w: [221, 125.6] }, cloudrim: { n: '東崖看雲石', w: [243.2, 98.4] }, backstele: { n: '後山界碑', w: [1.4, 149.6] } });
