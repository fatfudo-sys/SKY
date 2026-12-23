// 41-sect-1-kit.js — detail layer of the sect architecture, part 1: mesh tools (chamfered boxes, moulded profiles, smooth lathes, extrusions, sculpted
// fields), shared parts with levels of detail, instance lists. 40-arch.js calls A.sect.* while it builds; docs/modules/arch.md "Detail layer".
const XX = window.XX, A = XX && XX.arch; if (!A || !A.kit) return;
const K = A.kit, { sub, V, Q, TRI, face, toFine, polyInfo, offsetPoly } = K;
const PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const D = A.sect = {
  labels: { route: 1, sagaSects: 1, towerSpace: 1, mijing: 1, danfang: 1 },     // arch builders whose chunks get the detail layer too
  groups: [], parts: {}, partList: [], cfg: { near: 100, lod: 1, cell: 9, triPx: 3, err: 2.2 }, stats: {},
  M: { TILE: 20, STONE: 21, PAINT: 22, LACQ: 23, PAPER: 24, PLQ: 25 }                    // material ids of the detail shader (41-sect-3-gl.js); 0–16 as in 40-arch.js
};
const rnd = XX.rng ? XX.rng(9091) : Math.random;
D.rnd = rnd;

// ---- shapes. Winding does not matter (no culling, normals are explicit). Chamfers reuse the face normals on both sides, so they shade as a
// rounded arris and the interpolated normal gets shorter there: the shader reads |n| < 1 as "edge" and wears it. ---------------------------------
const ID = new Int32Array(24);
function bbox(cx, y0, cz, sx, sy, sz, o) {
  o = o || {}; const hx = sx / 2, hy = sy / 2, hz = sz / 2, cy = y0 + hy, b = Math.min(o.bev || .028, Math.min(sx, sy, sz) * .24), a0 = o.ao0 === undefined ? 1 : o.ao0, a1 = o.ao1 === undefined ? 1 : o.ao1;
  for (let i = 0; i < 8; i++) {
    const X = i & 1 ? 1 : -1, Y = i & 2 ? 1 : -1, Z = i & 4 ? 1 : -1, q = Y > 0 ? a1 : a0;
    K.grain(sz > sy); ID[i * 3] = V(cx + X * hx, cy + Y * (hy - b), cz + Z * (hz - b), X, 0, 0, Z * (hz - b) + hz, Y * (hy - b) + hy, q);
    K.grain(sx > sz); ID[i * 3 + 1] = V(cx + X * (hx - b), cy + Y * hy, cz + Z * (hz - b), 0, Y, 0, X * (hx - b) + hx, Z * (hz - b) + hz, q);
    K.grain(sx > sy); ID[i * 3 + 2] = V(cx + X * (hx - b), cy + Y * (hy - b), cz + Z * hz, 0, 0, Z, X * (hx - b) + hx, Y * (hy - b) + hy, q);
  }
  K.grain(0); const f = (a, b2, c, d, k) => Q(ID[a * 3 + k], ID[b2 * 3 + k], ID[c * 3 + k], ID[d * 3 + k]), e = (a, b2, k, l) => Q(ID[a * 3 + k], ID[b2 * 3 + k], ID[b2 * 3 + l], ID[a * 3 + l]);
  f(0, 2, 6, 4, 0); f(1, 3, 7, 5, 0); if (o.bot) f(0, 1, 5, 4, 1); if (!o.noTop) f(2, 3, 7, 6, 1); f(0, 1, 3, 2, 2); f(4, 5, 7, 6, 2);
  e(0, 4, 0, 1); e(1, 5, 0, 1); e(2, 6, 0, 1); e(3, 7, 0, 1); e(0, 2, 0, 2); e(1, 3, 0, 2); e(4, 6, 0, 2); e(5, 7, 0, 2); e(0, 1, 1, 2); e(2, 3, 1, 2); e(4, 5, 1, 2); e(6, 7, 1, 2);
  for (let i = 0; i < 8; i++) TRI(ID[i * 3], ID[i * 3 + 1], ID[i * 3 + 2]);
}
// outline → list of [x, y, nx, ny, arc length]: corners become chamfers of size b; a point with a third element is smooth. pts counter-clockwise when closed.
function prof(pts, b, open) {
  const n = pts.length, P = [], E = []; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = hyp(dx, dy) || 1e-6; E.push([dx / l, dy / l, l]); }
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = E[(i + n - 1) % n], c = E[i], A0 = !(open && i === 0), C0 = !(open && i === n - 1);
    if (p[2] && A0 && C0) { let x = a[1] + c[1], y = -a[0] - c[0]; const l = hyp(x, y) || 1; P.push([p[0], p[1], x / l, y / l]); continue; }
    if (A0) { const k = C0 ? Math.min(b, a[2] * .4) : 0; P.push([p[0] - a[0] * k, p[1] - a[1] * k, a[1], -a[0]]); }
    if (C0) { const k = A0 ? Math.min(b, c[2] * .4) : 0; P.push([p[0] + c[0] * k, p[1] + c[1] * k, c[1], -c[0]]); }
  }
  let s = 0; for (let i = 0; i < P.length; i++) { if (i) s += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P[i].push(s); }
  P.open = !!open; return P;
}
// sweep a profile (x = sideways, y = up) along a polyline; frames as in 40-arch sweep()
function psweep(pts, P, o) {
  o = o || {}; const n = pts.length, m = P.length, base = K.nv; let len = 0; const caps = [];
  K.grain(1);
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, n - 1)], p = pts[i]; if (i) len += hyp(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]);
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = hyp(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let sx = tz, sz = -tx, sl = hyp(sx, sz); if (sl < 1e-3) { sx = 1; sz = 0; sl = 1; } sx /= sl; sz /= sl;
    let ux = ty * sz, uy = tz * sx - tx * sz, uz = -ty * sx; if (o.vert) { ux = 0; uy = 1; uz = 0; }
    const k = o.taper ? o.taper(i / (n - 1)) : 1, dy = o.dy || 0, cp = [];
    for (let j = 0; j < m; j++) {
      const q = P[j], x = q[0] * k, y = q[1] * k + dy; V(p[0] + sx * x + ux * y, p[1] + uy * y, p[2] + sz * x + uz * y, sx * q[2] + ux * q[3], uy * q[3], sz * q[2] + uz * q[3], o.u0 ? o.u0 + len : len, q[4], o.ao ? o.ao(q[0], q[1], q[3]) : undefined);
      if (i === 0 || i === n - 1) cp.push([p[0] + sx * x + ux * y, p[1] + uy * y, p[2] + sz * x + uz * y]);
    }
    if (cp.length) caps.push([cp, i ? 1 : -1, [tx, ty, tz]]);
  }
  const nz = []; for (let j = 0; j < (P.open ? m - 1 : m); j++) { const a = P[j], b = P[(j + 1) % m]; if (hyp(a[0] - b[0], a[1] - b[1]) > 1e-6) nz.push(j); }      // a sharp corner (b = 0) has two points in one place
  for (let i = 0; i < n - 1; i++) for (const j of nz) { const j1 = (j + 1) % m, a = base + i * m; Q(a + j, a + j1, a + m + j1, a + m + j); }
  K.grain(0);
  if (!o.noCap && !P.open) for (const [cp, s, t] of caps) { let x = 0, y = 0, z = 0; for (const q of cp) { x += q[0]; y += q[1]; z += q[2]; } const c = V(x / m, y / m, z / m, t[0] * s, t[1] * s, t[2] * s, 0, 0), b0 = K.nv; for (let j = 0; j < m; j++) V(cp[j][0], cp[j][1], cp[j][2], t[0] * s, t[1] * s, t[2] * s, P[j][0], P[j][1]); for (let j = 0; j < m; j++) TRI(c, b0 + j, b0 + (j + 1) % m); }
}
const rectProf = (w, h, y0, b) => prof([[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]], b);
// moulding that runs round a polygon with mitred corners. rows: [out, y, smooth?]; seg(i) is called before the strip between row i and i+1 (set the style there)
function ringProf(p, rows, seg, o) {
  o = o || {}; const n = p.length, R = rows.map(r => r[0] ? offsetPoly(p, r[0]) : p), I = polyInfo(p), m = rows.length, N = [];
  for (let i = 0; i < m - 1; i++) { const dx = rows[i + 1][0] - rows[i][0], dy = rows[i + 1][1] - rows[i][1], l = hyp(dx, dy) || 1; N.push([dy / l, -dx / l, l]); }
  for (let i = 0; i < m - 1; i++) {
    if (seg && seg(i) === false) continue;
    const s0 = rows[i][2] && i ? N[i - 1] : null, s1 = rows[i + 1][2] && i < m - 2 ? N[i + 1] : null, c = N[i], nn = s => { if (!s) return c; const x = c[0] + s[0], y = c[1] + s[1], l = hyp(x, y) || 1; return [x / l, y / l]; }, n0 = nn(s0), n1 = nn(s1); let acc = 0;
    for (let k = 0; k < n; k++) {
      const k1 = (k + 1) % n, L = I.len[k], q = I.nrm[k]; if (o.skip && o.skip(k)) { acc += L; continue; }
      const f = (P0, y, N0, u, v, a) => V(P0[0], y, P0[1], q[0] * N0[0], N0[1], q[1] * N0[0], u, v, a), y0 = rows[i][1], y1 = rows[i + 1][1], a0 = rows[i][3] === undefined ? 1 : rows[i][3], a1 = rows[i + 1][3] === undefined ? 1 : rows[i + 1][3];
      const e = o.unit ? [0, Math.max(1, Math.round(L / o.unit))] : [acc, acc + L]; K.grain(1);
      const a = f(R[i][k], y0, n0, e[0], 0, a0), b = f(R[i][k1], y0, n0, e[1], 0, a0), c2 = f(R[i + 1][k1], y1, n1, e[1], c[2], a1), d = f(R[i + 1][k], y1, n1, e[0], c[2], a1); Q(a, b, c2, d); K.grain(0); acc += L;
    }
  }
}
// lathe with smooth normals; creases above 40°. o.ao(j, end), o.rad(angle, j) radius factor (normals follow), o.axis unused
function turn(x, y, z, P, n, o) {
  o = o || {}; const m = P.length, S = [], ph = o.phase || 0; let mr = 0, s = 0; for (const p of P) mr = Math.max(mr, p[0]);
  for (let j = 0; j < m - 1; j++) { const a = P[j], b = P[j + 1], l = hyp(b[0] - a[0], b[1] - a[1]) || 1e-6; S.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l, l]); }
  let prev = -1;
  const ring = (j, q, e) => {
    const b0 = K.nv; for (let i = 0; i <= n; i++) {
      const a = ph + i / n * TAU; let r = P[j][0], nr = q[0], tx = 0; if (o.rad) { const f = o.rad(a, j), g = (o.rad(a + .01, j) - f) / .01; r *= f; tx = -g / f; }
      const si = Math.sin(a), co = Math.cos(a); let X = si * nr + co * tx * nr, Z = co * nr - si * tx * nr, Y = q[1]; if (tx) { const l = hyp(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; }
      V(x + si * r, y + P[j][1], z + co * r, X, Y, Z, i / n * TAU * mr, s, o.ao ? o.ao(e ? j - 1 : j, e) : P[j][2]);
    } return b0;
  };
  for (let j = 0; j < m; j++) {
    const a = S[j - 1], c = S[j]; if (a) s += a[2];
    if (a && c && a[0] * c[0] + a[1] * c[1] > .76 && !o.flat) { const l = hyp(a[0] + c[0], a[1] + c[1]), b = ring(j, [(a[0] + c[0]) / l, (a[1] + c[1]) / l], 1); link(prev, b); prev = b; } else { if (a) link(prev, ring(j, a, 1)); if (c) prev = ring(j, c, 0); }
  }
  function link(a, b) { for (let i = 0; i < n; i++) Q(a + i, a + i + 1, b + i + 1, b + i); }
}
// regular grid surface p = f(u, v) with numeric normals
function surf(nu, nv, f, o) {
  o = o || {}; const b = K.nv, e = 1e-3, uv = o.uv || ((u, v) => [u, v]);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv, p = f(u, v), a = f(Math.max(u - e, 0), v), c = f(Math.min(u + e, 1), v), d = f(u, Math.max(v - e, 0)), g = f(u, Math.min(v + e, 1));
    const ax = c[0] - a[0], ay = c[1] - a[1], az = c[2] - a[2], bx = g[0] - d[0], by = g[1] - d[1], bz = g[2] - d[2]; let X = ay * bz - az * by, Y = az * bx - ax * bz, Z = ax * by - ay * bx; const l = (hyp(X, Y, Z) || 1) * (o.flip ? -1 : 1), t = uv(u, v);
    V(p[0], p[1], p[2], X / l, Y / l, Z / l, t[0], t[1], o.ao ? o.ao(u, v) : undefined);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j; Q(a, a + nv + 1, a + nv + 2, a + 1); }
}
function earclip(P) {
  const n = P.length, id = []; let ar = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; id.push(i); } if (ar < 0) id.reverse();
  const T = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 0;
  while (id.length > 2 && guard++ < 999) {
    let ok = false; for (let i = 0; i < id.length; i++) {
      const l = id.length, a = id[(i + l - 1) % l], b = id[i], c = id[(i + 1) % l]; if (cr(P[a], P[b], P[c]) <= 1e-12) continue;
      let hit = false; for (const q of id) if (q !== a && q !== b && q !== c && cr(P[a], P[b], P[q]) >= 0 && cr(P[b], P[c], P[q]) >= 0 && cr(P[c], P[a], P[q]) >= 0) { hit = true; break; }
      if (!hit) { T.push(a, b, c); id.splice(i, 1); ok = true; break; }
    } if (!ok) { id.splice(0, 1); }
  } return T;
}
// flat outline (local x, y; counter-clockwise) with thickness t along z, chamfer b. o.ring: border strip of that width in colour o.rc (painted edge lines)
function extr(P, t, b, o) {
  o = o || {}; const n = P.length, R = prof(P, 0), m = R.length, hz = t / 2, off = d => { const out = []; for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], c = P[(i + 1) % n]; let ax = p[0] - a[0], ay = p[1] - a[1], cx = c[0] - p[0], cy = c[1] - p[1]; const la = hyp(ax, ay) || 1, lc = hyp(cx, cy) || 1; ax /= la; ay /= la; cx /= lc; cy /= lc; const nx = -(ay + cy), ny = ax + cx, k = d / Math.max((nx * nx + ny * ny) / 2, .35); out.push([p[0] + nx * k, p[1] + ny * k]); } return out; };
  const I0 = off(b), tri = earclip(P), base = K.nv; K.grain(o.grain ? 1 : 0);
  for (const z of [-1, 1]) for (const q of R) V(q[0], q[1], z * (hz - b), q[2], q[3], 0, q[4], z * hz, o.aoR);
  for (let j = 0; j < m; j++) { const j1 = (j + 1) % m; if (hyp(R[j][0] - R[j1][0], R[j][1] - R[j1][1]) > 1e-6) Q(base + j, base + j1, base + m + j1, base + m + j); }
  const IN = o.ring ? off(o.ring) : I0;
  for (const z of [-1, 1]) {
    const f = K.nv, bs = base + (z > 0 ? m : 0); if (o.ring) K.style(o.rc, o.rm === undefined ? o.mt : o.rm, 0, o.rp || 0);
    for (let i = 0; i < n; i++) V(I0[i][0], I0[i][1], z * hz, 0, 0, z, I0[i][0], I0[i][1], o.aoF);
    let k = 0; for (let i = 0; i < n; i++) { while (hyp(R[k][0] - P[i][0], R[k][1] - P[i][1]) > 1e-6 && k < m - 1) k++; let k2 = k; while (k2 < m - 1 && hyp(R[k2 + 1][0] - P[i][0], R[k2 + 1][1] - P[i][1]) < 1e-6) k2++; const i1 = (i + 1) % n; let e = (k2 + 1) % m; Q(bs + k2, bs + e, f + i1, f + i); if (k2 > k) TRI(bs + k, bs + k2, f + i); k = Math.min(k2, m - 1); }
    let g = f; if (o.ring) { const g0 = K.nv; for (let i = 0; i < n; i++) V(IN[i][0], IN[i][1], z * hz, 0, 0, z, IN[i][0], IN[i][1], o.aoF); for (let i = 0; i < n; i++) { const i1 = (i + 1) % n; Q(f + i, f + i1, g0 + i1, g0 + i); } K.style(o.c, o.mt, 0, o.p1 || 0, o.p2 || 0); g = K.nv; for (let i = 0; i < n; i++) V(IN[i][0], IN[i][1], z * hz, 0, 0, z, IN[i][0], IN[i][1], o.aoF); }
    for (let i = 0; i < tri.length; i += 3) TRI(g + tri[i], g + tri[i + 1], g + tri[i + 2]);
  }
  K.grain(0);
}

// ---- sculpture: smooth union of rounded primitives, polygonised with surface nets --------------------------------------------------------------
// prims: [x0,y0,z0, x1,y1,z1, r0, r1, k?, flat?]  a round cone from a to b; k = blend radius (negative = carve away); flat = [sx,sy,sz] stretch about a
function sculpt(prims, cell, o) {
  o = o || {}; const mir = o.mirror, L = []; for (const p of prims) { L.push(p); if (mir && (Math.abs(p[0]) > 1e-4 || Math.abs(p[3]) > 1e-4) && !p.solo) { const q = p.slice(); q[0] = -q[0]; q[3] = -q[3]; L.push(q); } }
  const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of L) { if (p[8] < 0) continue; const s = p[9] || [1, 1, 1], r = Math.max(p[6], p[7]); for (let a = 0; a < 3; a++) { bb[a] = Math.min(bb[a], p[a] - r * s[a], p[a + 3] - r * s[a]); bb[a + 3] = Math.max(bb[a + 3], p[a] + r * s[a], p[a + 3] + r * s[a]); } }
  for (const p of L) { const f = p[9] ? Math.max(...p[9]) : 1; p.c = [(p[0] + p[3]) / 2, (p[1] + p[4]) / 2, (p[2] + p[5]) / 2]; p.R = Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]) / 2 + Math.max(p[6], p[7]) * f; }
  const pad = cell * 2, x0 = bb[0] - pad, y0 = bb[1] - pad, z0 = bb[2] - pad, nx = Math.ceil((bb[3] - bb[0] + 2 * pad) / cell) + 1, ny = Math.ceil((bb[4] - bb[1] + 2 * pad) / cell) + 1, nz = Math.ceil((bb[5] - bb[2] + 2 * pad) / cell) + 1;
  const dp = (p, x, y, z) => {
    const s = p[9]; let px = x - p[0], py = y - p[1], pz = z - p[2], bx = p[3] - p[0], by = p[4] - p[1], bz = p[5] - p[2], q = 1; if (s) { px /= s[0]; py /= s[1]; pz /= s[2]; bx /= s[0]; by /= s[1]; bz /= s[2]; q = Math.min(s[0], s[1], s[2]); }
    const l2 = bx * bx + by * by + bz * bz, t = l2 > 1e-12 ? clamp((px * bx + py * by + pz * bz) / l2, 0, 1) : 0; px -= bx * t; py -= by * t; pz -= bz * t; return (Math.sqrt(px * px + py * py + pz * pz) - (p[6] + (p[7] - p[6]) * t)) * q;
  };
  const fld = (x, y, z) => { let d = 1e3; for (const p of L) { const k = p[8] === undefined ? .06 : p[8], ux = x - p.c[0], uy = y - p.c[1], uz = z - p.c[2], lim = p.R + Math.abs(k) + Math.min(Math.abs(d), 9) + .01; if (ux * ux + uy * uy + uz * uz > lim * lim) continue; const e = dp(p, x, y, z); if (k < 0) { const h = Math.max(-k - Math.abs(d + e), 0) / -k; d = Math.max(d, -e) + h * h * -k * .25; } else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } } if (o.cutY !== undefined) d = Math.max(d, o.cutY - y); return d; };
  const G = new Float32Array(nx * ny * nz), at = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k += 4) for (let j = 0; j < ny; j += 4) for (let i = 0; i < nx; i += 4) {      // blocks of 4³ nodes far from the surface keep one value
    const f = fld(x0 + (i + 1.5) * cell, y0 + (j + 1.5) * cell, z0 + (k + 1.5) * cell), far = Math.abs(f) > cell * 4.2, k1 = Math.min(k + 4, nz), j1 = Math.min(j + 4, ny), i1 = Math.min(i + 4, nx);
    for (let c = k; c < k1; c++) for (let b = j; b < j1; b++) for (let a = i; a < i1; a++) G[at(a, b, c)] = far ? f : fld(x0 + a * cell, y0 + b * cell, z0 + c * cell);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, c = 0; const g = (a, b, d) => G[at(i + a, j + b, k + d)];
    const ed = (a, b, d, e, f, h) => { const u = g(a, b, d), v = g(e, f, h); if (u < 0 !== v < 0) { const t = u / (u - v); sx += a + (e - a) * t; sy += b + (f - b) * t; sz += d + (h - d) * t; c++; } };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { ed(0, a, b, 1, a, b); ed(a, 0, b, a, 1, b); ed(a, b, 0, a, b, 1); } if (!c) continue;
    let x = x0 + (i + sx / c) * cell, y = y0 + (j + sy / c) * cell, z = z0 + (k + sz / c) * cell, X, Y, Z; const e = cell * .3;
    for (let it = 0; it < 2; it++) { const p = fld(x + e, y - e, z - e), q = fld(x - e, y - e, z + e), r = fld(x - e, y + e, z - e), s = fld(x + e, y + e, z + e), f = (p + q + r + s) * .25; X = p - q - r + s; Y = r + s - p - q; Z = q + s - p - r; const l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; X /= l; Y /= l; Z /= l; if (!it) { x -= X * f; y -= Y * f; z -= Z * f; } }
    const q = cell * 2.2, ao = clamp(.35 + .65 * (fld(x + X * q, y + Y * q, z + Z * q) / q) * .7 + .65 * .3 * (fld(x + X * q * 3, y + Y * q * 3, z + Z * q * 3) / (q * 3)), .25, 1);
    if (o.col) o.col(x, y, z, ao); const t = o.uv ? o.uv(x, y, z) : [x, y]; vid[at(i, j, k)] = V(x, y, z, X, Y, Z, t[0], t[1], ao);
  }
  const quad = (a, b, c, d) => { if (a >= 0 && b >= 0 && c >= 0 && d >= 0) Q(a, b, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = G[at(i, j, k)] < 0; if (s !== G[at(i + 1, j, k)] < 0) quad(vid[at(i, j - 1, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i, j - 1, k)]);
    if (s !== G[at(i, j + 1, k)] < 0) quad(vid[at(i - 1, j, k - 1)], vid[at(i, j, k - 1)], vid[at(i, j, k)], vid[at(i - 1, j, k)]); if (s !== G[at(i, j, k + 1)] < 0) quad(vid[at(i - 1, j - 1, k)], vid[at(i, j - 1, k)], vid[at(i, j, k)], vid[at(i - 1, j, k)]);
  }
}

// ---- what the auto-upgraded primitives of 40-arch.js turn into ---------------------------------------------------------------------------------------
D.bbox = bbox;
D.turnOld = (x, y, z, P, n, o) => { let r = 0; for (const p of P) r = Math.max(r, p[0]); turn(x, y, z, P, Math.max(n, clamp(Math.ceil(r * TAU / .1), 8, 36)), { phase: o.phase, ao: o.ao }); };
D.sweepOld = (pts, w, h, o) => psweep(pts, rectProf(w, h, o.drop ? -h : 0, Math.min(.022, Math.min(w, h) * .22)), { vert: o.vert, taper: o.taper, noCap: o.noCap });

// ---- parts: small meshes drawn as instances. lods = builders from fine to rough, dist = switch distances (m), the last one = where it vanishes. --------
// root of the mean triangle area (m): on screen a level is too fine once its triangles get smaller than a pixel (41-sect-3-gl.js)
function edgeOf(a, b) {
  const X = K.fb.IX, F = K.fb.F; let s = 0; if (!F || b <= a) return 1; for (let i = a; i < b; i += 3) { const p = X[i] * 8, q = X[i + 1] * 8, r = X[i + 2] * 8, ax = F[q] - F[p], ay = F[q + 1] - F[p + 1], az = F[q + 2] - F[p + 2], bx = F[r] - F[p], by = F[r + 1] - F[p + 1], bz = F[r + 2] - F[p + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; s += Math.sqrt(x * x + y * y + z * z); }
  return Math.sqrt(s * .5 / ((b - a) / 3));
}
function part(name, lods, dist, o) {
  let p = D.parts[name]; if (p) return p; p = D.parts[name] = Object.assign({ name, L: [], d: dist, r: 1, id: D.partList.length }, o || {}); D.partList.push(p);
  const t0 = performance.now(); K.root(() => toFine(() => { for (const f of lods) { const i0 = K.ni; f(); p.L.push([i0, K.ni - i0, edgeOf(i0, K.ni)]); } })); p.ms = performance.now() - t0; return p;
}
let G = null;                                             // instance group of the open chunk
D.open = chunk => { G = chunk.g = { chunk, inst: {}, seg: [] }; D.groups.push(G); };
const c8 = v => clamp(v * 255, 0, 255) | 0;
// columns X, Y, Z and origin P in the current local frame
function putM(name, X, Y, Z, P, c, seed) {
  if (!G) return; const T = K.T, m = T.m, l = G.inst[name] || (G.inst[name] = []), t = c || [1, 1, 1], r = (i, v) => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2];
  l.push(r(0, X), r(0, Y), r(0, Z), T.x + r(0, P), r(3, X), r(3, Y), r(3, Z), T.y + r(3, P), r(6, X), r(6, Y), r(6, Z), T.z + r(6, P), c8(t[0]) | c8(t[1]) << 8 | c8(t[2]) << 16 | (((seed === undefined ? rnd() : seed) * 127) | 0) << 24);
}
// upright placement: yaw as in sub(); s = scale or [sx, sy, sz]; tilt about local X
function put(name, x, y, z, yaw, s, c, tilt, seed) {
  const a = Array.isArray(s) ? s : [s || 1, s || 1, s || 1], co = Math.cos(yaw || 0), si = Math.sin(yaw || 0), ct = Math.cos(tilt || 0), st = Math.sin(tilt || 0);
  putM(name, [co * a[0], 0, -si * a[0]], [si * st * a[1], ct * a[1], co * st * a[1]], [si * ct * a[2], -st * a[2], co * ct * a[2]], [x, y, z], c, seed);
}
Object.assign(D, { prof, psweep, rectProf, ringProf, turn, surf, extr, sculpt, part, put, putM });
