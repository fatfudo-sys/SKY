// 99-s-field-1-ground.js — 田地與藥園的地面模型：田埂、田間路、梯田的田坎與石階、藥園的石徑和藥畦；青州建築套件（XX.qzKit）的靜態件，遠近同一份網格。
//   版面與高度都來自 05-fields-early.js（XX.fields）；水面與稻子在 99-s-field-2-crop.js，屋舍農具在 99-s-field-3-props.js。說明見 docs/modules/fields.md
(() => {
'use strict';
const XX = window.XX, F = XX && XX.fields, K = XX && XX.qzKit; if (!F || !K || !K.add || !K.parts) return;
const M = K.M, P = K.parts, PI = Math.PI, hyp = Math.hypot, sin = Math.sin, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, h2 = F.h2, T = F.terr, { OX, OY, OZ, MUD } = F;
const W = F.look = {}, up = (x, y, z) => [x, y, z];
const ROW = (qz, p) => qz ? [OX - p[0], OZ + p[1]] : p, EARTHY = [.60, .52, .36], VERGE = [.46, .50, .27], WET = [.40, .34, .23];
W.EARTHY = EARTHY; W.VERGE = VERGE;
// 沿折線掃一個斷面：pts 世界 [x, z]；pr = [[橫向, 高, 材質, 顏色]…]，y0 基準高
const sweep = W.sweep = (b, pts, y0, pr) => {
  const n = pts.length, m = pr.length, fr = []; let u = 0; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], l = hyp(c[0] - a[0], c[1] - a[1]) || 1; if (i) u += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); fr.push([-(c[1] - a[1]) / l, (c[0] - a[0]) / l, u - 20]); }
  for (let j = 0; j < m - 1; j++) { const p = pr[j], q = pr[j + 1], el = hyp(q[0] - p[0], q[1] - p[1]) || 1, no = -(q[1] - p[1]) / el, ny = (q[0] - p[0]) / el; b.mat(p[2], p[3]).aux(p[4] || 0); const i0 = b.nv; b.need(n * 2, n * 6);
    for (let i = 0; i < n; i++) { const f = fr[i], w = p[5] ? Math.sin(f[2] * 2.3 + j) * p[5] : 0; for (const [e, t] of [[p, 0], [q, 1]]) { const o = e[0] + (t ? q[5] ? Math.sin(f[2] * 2.3 + j + 1) * q[5] : 0 : w); b.V(pts[i][0] + f[0] * o, (typeof y0 === 'function' ? y0(pts[i][0], pts[i][1]) : y0) + e[1], pts[i][1] + f[1] * o, f[0] * no, ny, f[1] * no, -f[1], 0, f[0], e[0], f[2], e[1] < -.1 ? .6 : 1); } }
    for (let i = 0; i < n - 1; i++) { const a = i0 + i * 2; b.Q(a, a + 1, a + 3, a + 2); } }
};
// ================= 平地水田的田埂、田間路 =================
const S = M.SOIL, bundPr = (w, path) => { const h = w / 2; return path ? [[-h - .32, -.42, S, WET, 0, .03], [-h - .02, -.05, S, VERGE, 0, .04], [-h + .34, .01, S, EARTHY, 0, .06], [-.28, .0, S, EARTHY], [0, .035, S, EARTHY], [.28, .0, S, EARTHY], [h - .34, .01, S, VERGE, 0, .06], [h + .02, -.05, S, WET, 0, .04], [h + .32, -.42, S, WET, 0, .03]] : [[-h - .20, -.42, S, WET, 0, .03], [-h + .01, -.045, S, VERGE, 0, .04], [-h * .35, .02, S, VERGE], [h * .35, .02, S, VERGE], [h - .01, -.045, S, WET, 0, .04], [h + .20, -.42, S, WET, 0, .03]]; };
for (const id in F.sites) { const s = F.sites[id], dy = s.qz ? OY : 0;
  for (const B of s.B) { B.E.forEach((e, i) => { if (!e) return; const pts = e.p.map(p => ROW(s.qz, p)), c = pts[pts.length >> 1], y = e.top + dy + (i % 7) * .0035; K.add({ x: c[0], z: c[1], k: 'field', one: 1, solid: false, noSh: 1, fn(b) { sweep(b, pts, y, bundPr(e.w, e.path)); } }); });
    // 碰撞用的田面（一塊一片）：鏡頭與技能的掃描要有底
    for (const c of B.C) { const pts = c.p.map(p => ROW(s.qz, p)); let x = 0, z = 0; for (const p of pts) { x += p[0]; z += p[1]; } x /= pts.length; z /= pts.length; c.c = [x, z]; c.w = pts; c.y = c.top + dy; K.add({ x, z, k: 'field', fn(b, lod) { if (lod !== 3) return; b.mat(S); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; b.tri([x, c.y - MUD, z], [q[0], c.y - MUD, q[1]], [p[0], c.y - MUD, p[1]]); } } }); } }
}
// ================= 梯田 =================
// 橫向取樣點：平均一公尺四，再加石階兩側與田塊交界
const STONE = W.stone = (k, u) => k > 0 && (sin(u * .075 + k * 2.3) + .5 * sin(u * .19 + k) > .25);
{ const us = k => { const L = []; for (let u = T.u0; u <= T.u1 + .01; u += 1.2) L.push(u); const add = v => { if (v > T.u0 && v < T.u1) L.push(v); }; for (const w of T.stairs) for (const e of [-T.sw - .16, -T.sw, 0, T.sw, T.sw + .16]) add(w + e); for (const c of T.cells[k]) for (const e of [-.56, -.32, .32, .56]) { add(c.a + e); add(c.b + e); } return L.sort((a, b) => a - b).filter((v, i, A) => !i || v - A[i - 1] > .06); };
  const ds = [-.44, -.05, .36, .46, .76, 1.05, 1.32], at = (u, s) => { const r = T.at(u, s); return [r.y, r.k, r.a]; };
  for (let k = 0; k <= T.K; k++) { const U = us(k), C = 16; for (let u0 = T.u0; u0 < T.u1; u0 += C) { const L = U.filter(u => u >= u0 - .001 && u <= u0 + C + .001); if (!L.length) continue; if (L[0] > u0 + .01) L.unshift(u0); { const e = Math.min(u0 + C, T.u1); if (L[L.length - 1] < e - .01) L.push(e); } const nx = u => k < T.K ? T.S(k + 1, u) - .44 : T.S(k, u) + 9.4, um = u0 + C / 2, sm = T.S(k, um), dn = k ? ds : [-2.9, -2.4, -1.1, 0, 1.1, 1.35];
    const rows = (u, m) => { const s = T.S(k, u), e = nx(u), A = dn.map(d => Math.min(s + d, e - .02)); for (let i = 1; i <= m; i++) A.push(lerp(s + dn[dn.length - 1], e, i / m)); return A; };
    K.add({ x: OX - um, z: OZ - sm, k: 'field', one: 1, noSh: 1, fn(b, lod) {
      const m = k === T.K ? 7 : 4, G = L.map(u => rows(u, m).map((s, si) => { const r = at(u, s), e = k && si < 4 && r[2] > .9 && r[1] !== 'path' ? 1 : 0, j1 = sin(u * 1.9 + k * 5 + si * 2) * .5 + sin(u * 4.3 + k + si) * .5; return [OX - u, r[0] + OY + e * j1 * (si > 1 ? .035 : .0), OZ - s - e * j1 * (si === 1 ? .14 : .05), r[1], r[2], u]; })), nj = G[0].length;
      for (let j = 0; j < nj - 1; j++) for (let i = 0; i < L.length - 1; i++) { const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; if (lod !== 3 && q.every(p => p[3] === 'paddy')) continue; if (q.every(p => p[4] < .02)) continue;
        const bank = k > 0 && j < 2, st = bank && STONE(k, (q[0][5] + q[1][5]) / 2) && q[0][4] > .6, pa = q.some(p => p[3] === 'path'), dry = q.every(p => p[3] === 'dry'); if (st) { b.mat(M.ASHLAR, [.74, .74, .62]); b.aux(0); } else b.mat(S, bank ? (h2(i + u0, k) < .5 ? [.42, .40, .25] : [.40, .43, .24]) : pa ? EARTHY : dry ? [.47, .39, .26] : j < 2 && k === 0 ? VERGE : VERGE); if (!st) b.aux(0);
        const n = [0, 0, 0], a = q[0], c = q[2], d = q[1], e = q[3], x1 = c[0] - a[0], y1 = c[1] - a[1], z1 = c[2] - a[2], x2 = e[0] - d[0], y2 = e[1] - d[1], z2 = e[2] - d[2]; n[0] = y1 * z2 - z1 * y2; n[1] = z1 * x2 - x1 * z2; n[2] = x1 * y2 - y1 * x2; let l = hyp(n[0], n[1], n[2]) || 1; if (n[1] < 0) l = -l;
        const i0 = b.nv; for (const p of q) b.V(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, -1, 0, 0, p[5] - um + (st ? .22 * sin(p[1] * 3.1 + k) : 0), bank ? p[1] - OY - k * 1.5 + (st ? .09 * sin(p[5] * .9 + k) + .05 * sin(p[5] * 2.7) : 0) : p[2] - (OZ - sm), bank ? .8 : 1); b.Q(i0, i0 + 3, i0 + 2, i0 + 1); } } });
  } }
  // 石階：每一階高差六級，條石踏步，兩旁矮石護邊
  const slab = [.94, .93, .86]; for (const w of T.stairs) for (let k = 1; k <= T.K; k++) { const s = T.S(k, w), r = P.rng(h2(w | 0, k)); K.add({ x: OX - w, z: OZ - s, k: 'field', solid: false, fn(b, lod) { const n = 6; b.push(OX - w, 0, OZ - s, 0); for (let i = 0; i < n; i++) { const t0 = (i + .0) / n, d = -1.7 + 2.1 * t0, y = T.lv(k - 1) + T.H * (i + 1) / n + OY - .02; b.mat(M.ASHLAR, slab, .86 + r() * .26).aux(1); b.seed(i * 31 + k * 7); b.box((r() - .5) * .08, y - .42, -(d + .20), T.sw * 2 - .1 - r() * .16, .44, .42, { ch: lod ? 0 : .025, a0: .55 }); }
      if (lod < 3) for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { b.mat(M.ROCK, [.98, .96, .88], .85 + r() * .3).aux(0); const q = r() * .1; if (lod === 2) { if (i & 1) continue; b.box(e * (T.sw + .10), T.lv(k - 1) + T.H * i / 4 + OY - .1, 1.6 - i * .56, .34, .62, .9); } else b.lump(e * (T.sw + .10 + q * .5), T.lv(k - 1) + T.H * (i + .3) / 4 + OY + .06, 1.6 - i * .56, .24 + q, .28 + q, .33, lod ? 6 : 9, lod ? 4 : 6, .16, r); } b.pop(); } }); }
}
// ================= 藥園 =================
{ const G = F.garden, Y = F.gardenY, STN = [1.04, 1.02, .95];
  // 地坪：石徑，一段一件
  for (const [pi, L] of G.paths.entries()) for (let i = 1; i < L.length; i++) { const a = L[i - 1], c = L[i], l = hyp(c[0] - a[0], c[1] - a[1]), n = Math.ceil(l / 1.6), pts = []; for (let j = 0; j <= n; j++) pts.push([lerp(a[0], c[0], j / n), lerp(a[1], c[1], j / n)]); K.add({ x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, k: 'field', one: 1, solid: false, noSh: 1, fn(b) { b.seed(pi * 40 + i * 7); sweep(b, pts, (x, z) => Y(x, z) + i * .004, [[-.92, -.10, M.STONE, [.88, .87, .82]], [-.90, .055, M.STONE, [.88, .87, .82]], [-.76, .055, M.FLAG, STN, 0], [.76, .055, M.STONE, [.88, .87, .82]], [.90, .055, M.STONE, [.88, .87, .82]], [.92, -.10, M.STONE, [.88, .87, .82]]]); } }); }
  // 轉角與路口的圓石墊
  for (const p of [[15.5, 85.7], [36.4, 85.7], [36.4, 91], [41.9, 93.4], [41.9, 101.8], [41.9, 109.6]]) K.add({ x: p[0], z: p[1], k: 'field', one: 1, solid: false, noSh: 1, fn(b) { b.push(p[0], Y(p[0], p[1]) + .068, p[1]); b.mat(M.FLAG, STN).aux(0); { const n = 20, i0 = b.nv; b.V(0, .006, 0, 0, 1, 0, 1, 0, 0, 0, 0); for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, x = Math.cos(a) * 1.16, z = sin(a) * 1.16; b.V(x, 0, z, 0, 1, 0, 1, 0, 0, x, z); } for (let i = 0; i < n; i++) b.T(i0, i0 + i + 2, i0 + i + 1); b.mat(M.STONE, [.88, .87, .82]); b.lathe(0, 0, 0, [[1.20, -.16], [1.16, 0]], n); } b.pop(); } });
  // 藥畦：條石框、隆起的黑土，畦間留腳
  for (const e of G.beds) K.add({ x: e.x, z: e.z, k: 'field', fn(b, lod) { const y = Y(e.x, e.z), w = e.r ? e.L : e.W, d = e.r ? e.W : e.L, r = P.rng(h2(e.x * 3, e.z)); b.push(e.x, y, e.z);
    if (lod === 3) { b.mat(M.STONE); b.box(0, -.4, 0, w + .1, .66, d + .1); b.pop(); return; } b.mat(S, [.30, .235, .16]).aux(0); P.surf(b, (s, t) => { const q = (s - .5) * w, v = (t - .5) * d, m = e.r ? v / e.W : q / e.W; return [q, .20 + .12 * Math.cos(m * PI) * .9 + .018 * sin(q * 9 + v * 5), v, q, v]; }, e.r ? 12 : 5, e.r ? 5 : 12, true);
    for (const [L, Sx, ax] of [[w, d, 0], [d, w, 1]]) for (const s of [-1, 1]) { let q = -L / 2; while (q < L / 2 - .05) { const g = Math.min(L / 2, q + (lod > 1 ? L : .55 + r() * .5)); b.mat(M.ASHLAR, [1, .99, .93], .84 + r() * .28).aux(1); b.seed(r() * 255); const c = (q + g) / 2, l = g - q - .012; ax ? b.box(s * Sx / 2, -.3, c, .15, .555 + r() * .02, l, { ch: lod ? 0 : .02, a0: .6 }) : b.box(c, -.3, s * Sx / 2, l, .555 + r() * .02, .15, { ch: lod ? 0 : .02, a0: .6 }); q = g; } } b.pop(); } });
}
if (K.space) { K.space(30, 156, 92); K.space(58, 2, -312); }
})();
