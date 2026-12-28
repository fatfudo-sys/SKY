// 99-rv-canal-2-look.js — 五行靈渠（二）：渠的模樣。半格寬的石砌小渠：兩邊砌石、轉彎、分岔；過石徑蓋石板，過臺邊從石口跌下去；
//   每塊田前一道小水門，兩塊田之間一方界石（接對了嵌玉發亮，接錯是素石）。水帶著剛流過那塊田的顏色，慢慢轉成下一行的顏色。
//   石頭一個網格、水一個網格；開渠那幾秒，水分成小段一段一段漲上來。水面的流動在 99-qz-in-3-gl.js（POND aux 4）。
//   XX.home.canal：build()、clear()、open(路線) 開渠的一幕、W(行) 水色
(() => {
'use strict';
const XX = window.XX, IN = XX && XX.interior, H = XX && XX.home, CN = H && H.canal, F = XX && XX.farm, Kt = IN && IN.kit; if (!CN || !Kt || !Kt.farm) return;
const { M, C, parts: Q } = Kt, { leaf, paint } = Kt.farm, rng = Q.rng, PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, P = S.player, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], sst = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t)), rnd = Math.random;
const WC = { wood: [.20, .66, .38], fire: [.92, .42, .22], earth: [.86, .66, .24], metal: [.66, .76, .80], water: [.16, .44, .74], balanced: [.52, .68, .54] }, SPR = [.28, .64, .62], DULL = [.42, .58, .58]; CN.W = el => WC[el] || SPR;
const ST = [1.10, 1.05, .95], ST2 = [.94, .88, .78], D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], KW = .085, HW = .165, KH = .085, WY = .036; let U = null;      // U：現在的渠 { R, bed, water, chunks, ox, oz }
const paved = (x, z) => { const m = IN.floorMat(x, z); return !!m && m !== 'grass' && m !== 'dirt'; };
const legCol = (R, k) => { const own = k ? WC[R.L[k - 1].el] : SPR, ok = k ? CN.fits(R.L[k - 1].el, R.L[k].el) : true; return { a: ok ? own : mix(own, DULL, .55), b: ok ? mix(own, WC[R.L[k].el] || SPR, .34) : DULL, g: ok ? k ? .62 : .34 : 0, ok }; };

function side(b, d, y, r, lod, t0, t1) {      // 一側的砌石：兩塊，縫落在不一樣的地方
  const alongX = d > 1, s = D4[d][alongX ? 1 : 0], c = s * (HW + KW / 2), q = lod ? 1 : .35 + r() * .3, L = t1 - t0; for (const [a, e] of q === 1 ? [[t0, t1]] : [[t0, t0 + L * q], [t0 + L * q, t1]]) { const h = KH + (r() - .5) * .022, w = e - a - .006, m = (a + e) / 2; b.mat(M.STONE, r() < .3 ? ST2 : ST, .88 + r() * .2); b.seed(r() * 255); if (alongX) b.box(m, y - .05, c, w, h + .05, KW, { ch: .012, a0: .55 }); else b.box(c, y - .05, m, KW, h + .05, w, { ch: .012, a0: .55 }); }
}
function bed(b, R, lod) {
  const r = rng(.37), N = R.cells, ox = U.ox, oz = U.oz, at = new Map(N.map(c => [c.i + ',' + c.j, c])), gate = new Map(); let run = 0;
  R.legs.forEach((L, k) => { const e = L.end, dx = L.o.x - e.x, dz = L.o.z - e.z, d = Math.abs(dx) > Math.abs(dz) ? dx > 0 ? 0 : 1 : dz > 0 ? 2 : 3; if (!gate.has(e.c)) gate.set(e.c, []); gate.get(e.c).push([d, L.p, k]); });
  const sp = R.sp, s0 = N[0], sd = Math.abs(sp.x - s0.x) / sp.w > Math.abs(sp.z - s0.z) / sp.d ? sp.x > s0.x ? 0 : 1 : sp.z > s0.z ? 2 : 3;
  const marks = new Map(); R.legs.forEach((L, k) => { if (!k) return; const own = L.P.filter(c => c.leg === k && !gate.has(c.c)), c = own[own.length >> 1]; if (c) marks.set(c.c, k); });
  for (const c of N) {
    b.push(c.x - ox, 0, c.z - oz); const y = c.y, con = d => c.m >> d & 1, G = gate.get(c.c) || [], g = d => G.find(q => q[0] === d), src = c === s0 ? sd : -1;
    b.mat(M.COBBLE, [.42, .44, .40]); b.seed(r() * 255); b.box(0, y - .03, 0, .5, .038, .5, { skip: 55 });
    for (const d of [0, 1]) if (!con(d) && !g(d) && src !== d) side(b, d, y, r, lod, -.25, .25);
    for (const d of [2, 3]) if (!con(d) && !g(d) && src !== d) side(b, d, y, r, lod, con(1) ? -.25 : -HW, con(0) ? .25 : HW);
    for (const a of [0, 1]) for (const e of [2, 3]) if ((con(a) || g(a)) && (con(e) || g(e))) { b.mat(M.STONE, ST, .95 + r() * .1); b.box(D4[a][0] * (HW + KW / 2), y - .05, D4[e][1] * (HW + KW / 2), KW, KH + .06, KW, { ch: .012, a0: .55 }); }
    if (src >= 0) spout(b, src, y, lod);
    for (const q of G) sluice(b, q, y, r, lod);
    if (marks.has(c.c)) { const k = marks.get(c.c), d = [0, 1, 2, 3].find(e => !con(e)); if (d != null) stone(b, D4[d], y, legCol(R, k), WC[R.L[k].el], r, lod); }
    const pv = paved(c.x, c.z), str = c.m === 3 || c.m === 12; run = pv && str && !G.length && !marks.has(c.c) ? run + 1 : 0;
    if (run && run % 4 !== 0) slab(b, c.m === 3, y, r, lod);      // 石徑上蓋板，走路不用跨
    else if (!pv && !lod) green(b, c, con, r);
    for (const d of [0, 2]) if (con(d)) { const n = at.get(c.i + D4[d][0] + ',' + (c.j + D4[d][1])); if (n && Math.abs(n.y - c.y) > .3) mouth(b, d, c, n, r, lod); }
    b.pop();
  }
}
const turn = d => d === 0 ? 0 : d === 1 ? PI : d === 2 ? -PI / 2 : PI / 2;      // 讓 +x 朝 d
function spout(b, d, y, lod) { b.push(0, y, 0, turn(d)); b.mat(M.STONE, ST2); for (const s of [-1, 1]) b.box(.22, -.02, s * .12, .16, .22, .07, { ch: .014 }); b.box(.24, .17, 0, .14, .07, .34, { ch: .018 }); b.mat(M.DARK, [.3, .3, .3]); b.box(.255, 0, 0, .09, .17, .18, { skip: 0 }); if (!lod) { paint(b, [.40, .62, .56]); b.lathe(.24, .24, 0, [[.05, 0], [.062, .02], [.045, .045], [.026, .07], [0, .082]], 8); } b.pop(); }
// 水門：兩根小石柱、一根橫木、一片提起來的木閘，閘上嵌這塊田的五行玉
function sluice(b, q, y, r, lod) {
  b.push(0, y, 0, turn(q[0])); const el = q[1].el, c = WC[el] || SPR; b.mat(M.STONE, ST2, .9); b.box(.235, -.04, 0, .06, .06, .34, { ch: 0 });
  for (const s of [-1, 1]) { b.mat(M.STONE, ST, .96 + r() * .08); b.box(.225, -.05, s * .20, .085, .35, .085, { ch: .014, a0: .6 }); b.mat(M.STONE, ST2); if (lod) b.box(.225, .30, s * .20, .10, .04, .10, {}); else b.lathe(.225, .30, s * .20, [[.052, 0], [.064, .016], [.05, .034], [.030, .062], [0, .078]], 8); }
  b.mat(M.WOOD, C.dark || [.5, .32, .2]); b.beam([.225, .265, -.25], [.225, .265, .25], .034, .034); if (!lod) b.pole([.225, .10, 0], [.225, .345, 0], .010, .010, 6); b.mat(M.PLANK, [.66, .46, .30]); b.box(.225, .075, 0, .022, .125, .30, { ch: .004, skip: 0 });
  b.mat(M.GLOW, c).lamp(1).circ(7); if (lod) b.box(.209, .11, 0, .012, .06, .06, { skip: 0 }); else for (const s of [-1, 1]) { b.push(.225 + s * .012, .138, 0, 0, 0, -s * PI / 2); b.lathe(0, 0, 0, [[.034, 0], [.034, .006], [.020, .014], [0, .017]], 10); b.pop(); } b.circ(0).lamp(0);
  b.pop();
}
// 界石：矮矮一方，接對了頂上開一朵玉蓮
function stone(b, d, y, L, next, r, lod) {
  b.push(d[0] * .30, y, d[1] * .30, r() * .3); b.mat(M.ROCK, [1.02, .98, .90]); b.lump(0, .03, 0, .13, .07, .12, 8, 4, .18, r); b.mat(M.STONE, L.ok ? ST : ST2, L.ok ? 1 : .8); b.lathe(0, .06, 0, [[.085, 0], [.095, .03], [.075, .05], [.085, .09], [.07, .11], [0, .11]], lod ? 6 : 10);
  if (L.ok) { const c = mix(next || SPR, [1, 1, .95], .25); if (!lod) for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = (i + k * .5) / 6 * TAU; b.mat(M.GLOW, mix(c, [1, 1, 1], k ? .1 : .3)).lamp(.6).circ(7); const x = cos(a), z = sin(a), R0 = k ? .025 : .035, R1 = k ? .055 : .085, h = k ? .085 : .055; b.tri([x * R0 - z * .022, .175, z * R0 + x * .022], [x * R0 + z * .022, .175, z * R0 - x * .022], [x * R1, .175 + h, z * R1], 0, 0, 1); b.tri([x * R0 + z * .022, .175, z * R0 - x * .022], [x * R0 - z * .022, .175, z * R0 + x * .022], [x * R1, .175 + h, z * R1], 0, 0, 1); } b.mat(M.GLOW, c).lamp(1).circ(7); b.lathe(0, .17, 0, [[.030, 0], [.034, .02], [.022, .045], [0, .055]], lod ? 5 : 8); b.circ(0).lamp(0); }
  else if (!lod) { b.mat(M.LEAF, [.40, .46, .22]); for (let i = 0; i < 5; i++) leaf(b, [cos(i * 1.3) * .05, .165, sin(i * 1.3) * .05], i * 1.3, .5, .07, .03, [.40, .46, .22], 0); } b.pop();
}
function slab(b, x, y, r, lod) { b.push(0, y, 0, x ? 0 : PI / 2); for (const u of lod ? [0] : [-.125, .125]) { b.mat(M.STONE, r() < .5 ? ST : ST2, .94 + r() * .12); b.seed(r() * 255); b.box(u + (r() - .5) * .01, .072 + r() * .006, (r() - .5) * .02, lod ? .43 : .205, .042, .47, { ch: .012, skip: 0 }); } b.pop(); }
function green(b, c, con, r) { const L = [[.24, .60, .30], [.42, .56, .20], [.32, .48, .20]]; for (let d = 0; d < 4; d++) { if (con(d) || r() > .5) continue; const [x, z] = D4[d], t = (r() - .5) * .4, X = x * .275 + (x ? 0 : t), Z = z * .275 + (z ? 0 : t); if (IN.objectAt(c.x + x * .3, c.z + z * .3)) continue; const n = 3 + (r() * 3 | 0), k = L[r() * 3 | 0]; for (let i = 0; i < n; i++) leaf(b, [X + (r() - .5) * .10, c.y, Z + (r() - .5) * .10], r() * TAU, .9 + r() * .4, .09 + r() * .12, .014, k, 10); if (r() < .22) { b.push(X, c.y + .13, Z); b.mat(M.LEAF, r() < .5 ? [1, .92, .70] : [.86, .72, 1]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.tri([0, 0, 0], [cos(a - .5) * .028, .010, sin(a - .5) * .028], [cos(a + .5) * .028, .010, sin(a + .5) * .028], 0, 0, 1); } b.pop(); } } }
// 臺邊：上面一個石口（可以從欄杆下面過），一片往外伸的石舌，下面一圈承水的石頭
function mouth(b, d, c, n, r, lod) {
  const down = n.y < c.y, hi = down ? c : n, lo = down ? n : c, e = down ? d : d ^ 1, sx = down ? 0 : D4[d][0] * .5, sz = down ? 0 : D4[d][1] * .5; b.push(sx, 0, sz, turn(e)); b.mat(M.STONE, ST2, .96); for (const s of [-1, 1]) b.box(.19, hi.y - .05, s * .235, .26, .36, .12, { ch: .016, a0: .7 }); b.mat(M.STONE, ST); b.box(.19, hi.y + .27, 0, .30, .12, .62, { ch: .022, skip: 0 }); b.mat(M.DARK, [.25, .25, .25]); b.box(.19, hi.y + .02, 0, .10, .26, .36, { skip: 12 });
  b.mat(M.STONE, ST); b.box(.40, hi.y - .075, 0, .30, .095, .38, { ch: .018, skip: 0 }); for (const s of [-1, 1]) b.box(.40, hi.y + .01, s * .165, .28, .055, .055, { ch: .010, skip: 0 });
  b.mat(M.ROCK, [.98, .94, .86]); for (let i = 0, m = lod ? 5 : 9; i < m; i++) { const a = i / m * TAU + r() * .3; if (cos(a) > .85 || Math.abs(sin(a)) < .4 && cos(a) < 0) continue; b.lump(.72 + cos(a) * .27, lo.y + .03, sin(a) * .28, .07 + r() * .04, .06 + r() * .04, .06 + r() * .04, 6, 4, .2, r); } b.pop();
}

// ---- 水：每格順著水路一片；轉彎走圓弧，外側補滿方角 ------------------------------------------------------------------------------------------------------
function water(b, R, list, lod) {
  const at = new Map(R.cells.map(c => [c.i + ',' + c.j, c])), LC = R.legs.map((_, k) => legCol(R, k)), span = R.legs.map((L, k) => { const A = L.P.filter(c => c.leg === k); return [A.length ? A[0].s : 0, Math.max(1, A.length)]; });
  const col = (c, t) => { const L = LC[c.leg], s = span[c.leg], f = clamp((c.s - s[0] + t) / s[1], 0, 1), p = c.leg ? LC[c.leg - 1].b : SPR; let q = f < .16 ? mix(p, L.a, f / .16) : L.a; q = mix(q, L.b, sst((f - .45) / .55)); b.mat(M.POND, q).aux(4).lamp(L.g); };
  for (const c of list) {
    const X = c.x - U.ox, Z = c.z - U.oz, y = c.y + WY, v0 = c.s * .5 % 60, inn = c.pv == null ? -1 : c.pv, out = c.nx, rows = []; b.seed(40);
    if (inn >= 0 && out >= 0 && out !== inn && (inn ^ 1) !== out) { const A = D4[inn], B = D4[out], n = lod ? 3 : 6, qx = (A[0] + B[0]) * .25, qz = (A[1] + B[1]) * .25; for (let i = 0; i <= n; i++) { const a = i / n * PI / 2, ex = -B[0] * cos(a) - A[0] * sin(a), ez = -B[1] * cos(a) - A[1] * sin(a), m = Math.max(cos(a), sin(a)); rows.push([qx + ex * .08 / m, qz + ez * .08 / m, qx + ex * .42 / m, qz + ez * .42 / m, i / n]); } }
    else { const f = inn >= 0 ? D4[inn] : out >= 0 ? [-D4[out][0], -D4[out][1]] : [-1, 0], t = out >= 0 ? D4[out] : [-f[0], -f[1]], a0 = inn >= 0 ? .25 : .17, a1 = out >= 0 ? .25 : .17, nx = -t[1] * .17, nz = t[0] * .17; for (const [q, k] of [[f, 0], [t, 1]]) { const e = k ? a1 : a0; rows.push([q[0] * e - nx, q[1] * e - nz, q[0] * e + nx, q[1] * e + nz, k]); } }
    let p = -1; for (let i = 0; i < rows.length; i++) { const q = rows[i], w = rows[Math.min(rows.length - 1, i + 1)], u = rows[Math.max(0, i - 1)], tx = w[0] + w[2] - u[0] - u[2], tz = w[1] + w[3] - u[1] - u[3], l = Math.hypot(tx, tz) || 1; col(c, q[4]); const k = b.nv; b.V(X + q[0], y, Z + q[1], 0, 1, 0, -tz / l, 0, tx / l, -.16, v0 + q[4] * .5); b.V(X + q[2], y, Z + q[3], 0, 1, 0, -tz / l, 0, tx / l, .16, v0 + q[4] * .5); if (p >= 0) { const x1 = rows[i - 1], cr = (x1[2] - x1[0]) * (q[1] - x1[1]) - (x1[3] - x1[1]) * (q[0] - x1[0]); if (cr < 0) b.Q(p, p + 1, k + 1, k); else b.Q(p + 1, p, k, k + 1); } p = k; }
    for (let d = 0; d < 4; d++) { if (!(c.m >> d & 1)) continue; const n = at.get(c.i + D4[d][0] + ',' + (c.j + D4[d][1])); if (!n) continue; const nn = -D4[d][1] * .165, nz = D4[d][0] * .165, ex = D4[d][0] * .25, ez = D4[d][1] * .25;
      if (d !== inn && d !== out) { col(n, 0); const t = [D4[d][0], D4[d][1]], o = .15, i0 = b.nv; for (const [e, v] of [[o, -.10], [.25, 0]]) for (const s of [-1, 1]) b.V(X + t[0] * e + nn * s, y + .002, Z + t[1] * e + nz * s, 0, 1, 0, nn, 0, nz, s * .16, n.s * .5 % 60 + v); b.Q(i0 + 1, i0, i0 + 2, i0 + 3); }
      const dy = c.y - n.y; if (dy > .012 && dy < .3) { col(n, 0); b.face([X + ex + nn, n.y + WY - .004, Z + ez + nz], [X + ex - nn, n.y + WY - .004, Z + ez - nz], [X + ex - nn, y, Z + ez - nz], [X + ex + nn, y, Z + ez + nz], 0, 0, 0, 1, 1); }
      if (Math.abs(dy) >= .3 && c.y > n.y) fall(b, X, Z, d, c.y, n.y, c, n, col, lod); }
  }
}
function fall(b, X, Z, d, y0, y1, c, n, col, lod) {
  b.push(X, 0, Z, turn(d)); col(n, 0); b.face([.24, y0 + WY - .008, .14], [.56, y0 + WY - .012, .14], [.56, y0 + WY - .012, -.14], [.24, y0 + WY - .008, -.14], 0, 0, 0, 1, 1); const L = legHue(b);
  b.mat(M.POND, mix(L, [.6, .72, .72], .45)).aux(2); const nu = 6, nv = lod ? 5 : 9, i0 = b.nv; b.need((nu + 1) * (nv + 1), nu * nv * 6); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, t = j / nv, h = lerp(y0 + WY, y1 + .02, t * t * .75 + t * .25); b.lamp(Math.abs(u) * .8); b.V(.55 + t * .17 + .012 * sin(u * 5), h, u * (.135 + t * .03), 1, .15, 0, 0, 0, -1, u * .16, t * (y0 - y1)); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * (nu + 1) + i; b.Q(a + 1, a, a + nu + 1, a + nu + 2); } b.lamp(0);
  if (H.sect && H.sect.foam) H.sect.foam(b, .73, y1 + WY + .012, 0, .20); b.pop();
}
const legHue = b => [b.cr / 128, b.cg / 128, b.cb / 128];

// ---- 放進院子 -------------------------------------------------------------------------------------------------------------------------------------------
let cur = null; const big = { layer: 'rug', walk: 1, contact: 0, nobatch: 1, noFade: 1, size: [.5, .5], h: .8 };
IN.kind('canal_bed', Object.assign({}, big, { lod: 1, far: 1, key: o => o.k, build(b, o, lod) { bed(b, o.R, lod); } }));
IN.kind('canal_water', Object.assign({}, big, { lod: 1, key: o => o.k, build(b, o, lod) { water(b, o.R, o.list || o.R.cells, lod); } }));
// 漂在水上的小蓮燈
IN.kind('canal_boat', Object.assign({}, big, { key: () => '1', build(b) { for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = (i + k * .5) / 6 * TAU, c = k ? [1, .86, .80] : [.98, .62, .60], w = .026, R0 = .012, R1 = k ? .042 : .062, h = k ? .044 : .024; b.mat(M.LEAF, c); const x = cos(a), z = sin(a); b.tri([x * R0 - z * w, .006, z * R0 + x * w], [x * R0 + z * w, .006, z * R0 - x * w], [x * R1, h, z * R1], 0, 0, 1); b.tri([x * R0 + z * w, .006, z * R0 - x * w], [x * R0 - z * w, .006, z * R0 + x * w], [x * R1, h, z * R1], 0, 0, 1); } b.mat(M.GLOW, [1, .82, .46]).lamp(1); b.lathe(0, .010, 0, [[.010, 0], [.013, .012], [.006, .028], [0, .036]], 6); } }));
let sn = 0; const add = (k, opt, y) => { const o = IN.add(k, U.ox, U.oz, 0, Object.assign({ free: true, fixed: true }, opt), true); if (o) o.y = y || 0; return o; };
CN.clear = function () { if (!U) return; for (const o of [U.bed, U.water].concat(U.chunks || [], U.boats || [])) if (o && !o.gone) IN.remove(o); for (const k of ['canal_bed', 'canal_water']) IN.freshKind(k); U = null; cur = null; };
const key = R => R.cells.map(c => c.c + '.' + c.m).join() + R.L.map(p => p.el[0] + p.el[1]).join('') + R.cut + GQ.q('water');
CN.build = function (R, dry) {
  if (!H.isHome()) return; R = R || CN.route(CN.data().s); if (!R.cells.length || !CN.can()) { CN.clear(); return; } const k = key(R); if (cur === k && !dry) return; CN.clear(); cur = k; U = { R, ox: Math.floor(IN.room.size[0] / 2), oz: Math.floor(IN.room.size[1] / 2), boats: [] }; const id = ++sn;
  U.bed = add('canal_bed', { R, k: 'b' + id }); if (dry) { U.chunks = []; const L = R.cells; for (let i = 0; i < L.length; i += 4) { const o = add('canal_water', { R, list: L.slice(i, i + 4), k: 'w' + id + '_' + i }, -.12); if (o) { o.s0 = L[i].s; U.chunks.push(o); } } } else fill(id);
};
function fill(id) { for (const o of U.chunks || []) IN.remove(o); U.chunks = null; U.water = add('canal_water', { R: U.R, k: 'w' + (id || ++sn) }); const L = U.R.legs, n = U.R.cells.length > 14 && GQ.q('water') !== 'low' ? 4 : 0; if (n && L.length) { const W = []; for (const l of L) for (const c of l.P) if (W[W.length - 1] !== c) W.push(c); U.way = W; for (let i = 0; i < n; i++) { const o = add('canal_boat', {}); if (o) { o.at = i / n * W.length; U.boats.push(o); } } } }

// ---- 開渠：水頭從泉眼一路走到底，鏡頭跟著，任何一鍵都可以略過 --------------------------------------------------------------------------------------------
const few = () => GQ.q('water') === 'low' ? .3 : GQ.q('water') === 'med' ? .6 : 1, room = () => parts.length < 1300; let A = null;
const spark = (x, y, z, c, n, sp, up) => { const O = IN.O; for (let i = 0; i < n * few() && room(); i++) { const a = rnd() * TAU, s = sp * (.4 + rnd() * .8); spawnPart(O[0] + x + cos(a) * .06, O[1] + y + .06, O[2] + z + sin(a) * .06, cos(a) * s, up * (.4 + rnd() * .8), sin(a) * s, c, .014 + rnd() * .018, 1, .5 + rnd() * .5, 5); parts[parts.length - 1].g = up > .8 ? 4 : .2; } };
const snd = k => { try { H.place.snd(k); } catch (e) { /* audio */ } };
CN.open = function (R) { if (!H.isHome() || H.place.on || !R || !R.cells.length) return false; CN.build(R, true); if (!U) return false; const n = R.cells.length; A = { R, t: 0, s: 0, sp: clamp(n / 6.5, 5, 22), leg: 0, q: 0, d0: S.cam.dist, x: R.cells[0].x, z: R.cells[0].z, m: IN.tune.min }; IN.viewAt = { x: IN.toRoom(P.x, P.z)[0], z: IN.toRoom(P.x, P.z)[1], sx: 0, sy: 0 }; CN.opening = true; veil(1); snd('open'); return true; };
function done(skip) { const a = A; if (!a) return; A = null; CN.opening = false; veil(0); IN.viewAt = null; S.cam.dist = a.d0; if (U) { fill(); snd('done'); } void skip; const n = CN.n(); try { XX.ui.toast(n ? '靈渠通了：接對 ' + n + ' 段，渠邊的作物生長 +' + Math.round(CN.pct() * 100) + '%' : '靈渠通了。照木、火、土、金、水的次序接，作物會長得更快'); } catch (e) { /* hud */ } }
CN.skip = () => { if (A && A.t > .35) done(1); };
// 整個畫面都能點一下略過；鍵盤任一鍵、手把 A／B 也行，而且那一下不會變成跳或揮劍
let W_ = null; function veil(on) {
  if (on && !W_) { const D = document, st = D.createElement('style'), e = n => 'env(safe-area-inset-' + n + ')'; st.textContent = `#hmW{position:fixed;inset:0;z-index:46;display:none;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}#hmW.on{display:block}#hmW span{position:absolute;left:50%;transform:translateX(-50%);top:calc(14px + ${e('top')});min-width:76px;padding:0 18px;border-radius:22px;border:1px solid rgba(240,214,160,.55);background:rgba(28,19,10,.62);color:#f6e6c2;font:500 16px/44px "Noto Serif TC","Songti TC","Source Han Serif TC","PMingLiU",serif;letter-spacing:.12em;text-align:center;box-sizing:border-box}body:has(#hmW.on) :is(#xhPrompt,#xpPrompt){visibility:hidden!important}`; D.head.appendChild(st); W_ = D.createElement('div'); W_.id = 'hmW'; W_.innerHTML = '<span role="button">略過</span>'; D.body.appendChild(W_); W_.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); CN.skip(); }); }
  if (W_) W_.classList.toggle('on', !!on);
}
addEventListener('keydown', e => { if (!A || /^F\d/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); CN.skip(); }, true);
function play(dt) {
  const a = A, C_ = a.R.cells; a.t += dt; if (a.t > .7) a.s += a.sp * dt; const i = Math.min(C_.length - 1, a.s | 0), c = C_[i], k = 1 - Math.exp(-dt * 4.5), v = IN.viewAt || (IN.viewAt = { x: c.x, z: c.z }); v.x += (c.x - v.x) * k; v.z += (c.z - v.z) * k; S.cam.dist += (9.5 - S.cam.dist) * (1 - Math.exp(-dt * 2.5));
  if (Math.hypot(P.vx || 0, P.vz || 0) > 2.5 && a.t > 1) return done(1);
  for (const o of U.chunks || []) { const f = clamp((a.s - o.s0 + 1) / 3, 0, 1); o.y = -.12 * (1 - sst(f)); o.hide = f <= 0; } if (a.s > 0 && i !== a.q) { a.q = i; const L = legCol(a.R, c.leg); spark(c.x, c.y, c.z, mix(L.a, [1, 1, 1], .4), 5, .7, 1.5); if (i % 5 === 0) snd('brush'); }
  const l = a.R.legs[a.leg]; if (l && a.s >= l.end.s) { const e = l.end, col = WC[l.p.el], ok = a.leg && CN.fits(a.R.L[a.leg - 1].el, l.p.el); spark(e.x, e.y + .25, e.z, col, ok ? 26 : 9, .9, .7); if (ok) { spark(l.o.x, l.o.y + .2, l.o.z, mix(col, [1, 1, .9], .3), 30, 1.3, .6); snd('done'); } else snd('put'); a.leg++; }
  if (a.s > C_.length + 3) done();
}
let wait = 0, seen = ''; const need = () => { wait = .25; };
IN._on.push({ tick(dt) {
  if (!H.isHome()) { if (U) CN.clear(); return; } if (A) { play(Math.min(dt, .1)); return; } if (wait > 0 && (wait -= dt) <= 0 && !H.place.on) { const R = CN.check(); if (R) CN.build(R); else CN.clear(); } if (U && seen !== GQ.q('water')) { seen = GQ.q('water'); cur = null; need(); }
  if (U && U.boats && U.boats.length && U.way) { const W = U.way; for (const o of U.boats) { o.at += dt * 1.1; if (o.at >= W.length - 1) o.at = 0; const i = o.at | 0, f = o.at - i, p = W[i], q = W[i + 1] || p, r = W[i + 2] || q, h = Math.abs(p.y - q.y) > .3; const s = f, x = lerp(lerp(p.x, q.x, .5 + s * .5) * .5 + lerp(p.x, q.x, s * .5 + .5) * .5, lerp(q.x, r.x, s * .5), s * .5), z = lerp(lerp(p.z, q.z, .5 + s * .5), lerp(q.z, r.z, s * .5), s * .5); o.x = x; o.z = z; o.y = (h ? lerp(p.y, q.y, sst(f * 2 - .8)) : lerp(p.y, q.y, sst(f * 3 - 1))) + WY + .004 * sin(XX.time * 2 + i); o.spin = XX.time * .5 + o.id; } }
}, close() { if (A) { A = null; CN.opening = false; veil(0); IN.viewAt = null; } CN.clear(); } });
XX.on('interiorEnter', () => { if (H.isHome()) wait = .05; }); for (const e of ['homeChanged', 'homeExpanded', 'homeFacility', 'fieldGrade']) XX.on(e, need); XX.on('homePlace', on => { if (!on) need(); });
XX.on('canalChange', e => { if (!H.isHome()) return; if (e.quiet || !e.R || !e.R.cells.length) { need(); return; } CN.pend = e.R; }); XX.on('state', s => { if (s === 'play' && CN.pend) { const R = CN.pend; CN.pend = null; if (!CN.open(R)) need(); } });
// 田換了土：顏色跟著換
let els = ''; XX.on('farmChange', () => { if (!U) return; const k = U.R.L.map(p => p.el).join(); if (k !== els) { if (els) need(); els = k; } });
})();
