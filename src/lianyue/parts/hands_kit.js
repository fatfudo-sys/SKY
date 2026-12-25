// 手（漣月以外的體格）：掌與手指在漣月手的座標裡以距離場長出，再以腕為原點放大到體格的尺寸。
// 粗細由 form.hand 給：k 長度倍率、fat 指粗、palm 掌寬。做到腕上約 10 公分，其上由袖口蓋住。骨名、次序與漣月相同。
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (a, n, k) => [a[0] + n[0] * k, a[1] + n[1] * k, a[2] + n[2] * k];
const cone = (p, a, b, ra, rb, dip = 0) => { const ba = sub(b, a), pa = sub(p, a), t = clamp(dot(pa, ba) / dot(ba, ba)); return Math.hypot(pa[0] - ba[0] * t, pa[1] - ba[1] * t, pa[2] - ba[2] * t) - lerp(ra, rb, t) + dip * Math.sin(t * Math.PI); };
const JO = {
  thumb: { j: [[0.5130, 1.3145, 0.0000], [0.5330, 1.3040, 0.0190], [0.5515, 1.2935, 0.0310], [0.5665, 1.2850, 0.0375]], r: [0.0092, 0.0062, 0.0050, 0.0028] },
  index: { j: [[0.5590, 1.3215, 0.0050], [0.5885, 1.3232, 0.0070], [0.6085, 1.3208, 0.0076], [0.6235, 1.3165, 0.0076]], r: [0.0060, 0.0047, 0.0040, 0.0024] },
  middle: { j: [[0.5620, 1.3230, -0.0086], [0.5950, 1.3232, -0.0084], [0.6175, 1.3192, -0.0080], [0.6345, 1.3135, -0.0078]], r: [0.0061, 0.0048, 0.0041, 0.0025] },
  ring: { j: [[0.5585, 1.3208, -0.0216], [0.5890, 1.3185, -0.0236], [0.6095, 1.3135, -0.0240], [0.6250, 1.3075, -0.0238]], r: [0.0059, 0.0046, 0.0039, 0.0024] },
  pinky: { j: [[0.5515, 1.3165, -0.0328], [0.5745, 1.3130, -0.0372], [0.5895, 1.3085, -0.0386], [0.6020, 1.3035, -0.0388]], r: [0.0052, 0.0040, 0.0034, 0.0021] },
};
const FN = Object.keys(JO), W0 = [0.500, 1.321, -0.018];

export async function build(ctx) {
  const { rig, form, kit, anat, toon, PAL, rest } = ctx, { k: K, fat, palm: PW } = form.hand, W = form.joints.L_hand;
  const out = (p) => [W[0] + (p[0] - W0[0]) * K, W[1] + (p[1] - W0[1]) * K, W[2] + (p[2] - W0[2]) * K];
  // 掌寬：掌骨列以中指為軸向兩側展開，手指根跟著移
  const wide = (p) => [p[0], p[1], -0.0140 + (p[2] + 0.0140) * lerp(1, PW, smooth(0.500, 0.545, p[0]))];
  const FG = Object.fromEntries(FN.map((n) => [n, { j: JO[n].j.map(wide), r: JO[n].r.map((r, i) => r * fat * (i === 3 ? 1.06 : 1)) }]));
  const fingerSDF = (p, f) => { let d = 1; for (let i = 0; i < 3; i++) d = smin(d, cone(p, f.j[i], f.j[i + 1], f.r[i], f.r[i + 1], i < 2 ? 0.0007 : -0.0003), 0.0016); return d; };
  function palmSDF(p) {
    const x = clamp(p[0], 0.40, 0.515), w = smooth(0.440, 0.522, p[0]), k = Math.hypot((p[1] - lerp(1.3230, 1.3205, w)) / (lerp(0.0222, 0.0134, w) * fat), (p[2] + 0.018) / (lerp(0.0232, 0.0208, w) * PW)), e = (k - 1) * 0.0150; let d = Math.hypot(Math.max(e, 0), p[0] - x) + Math.min(e, 0);
    for (const [n, z, r] of [['index', -0.0075, 0.0095], ['middle', -0.0145, 0.0100], ['ring', -0.0215, 0.0096], ['pinky', -0.0275, 0.0088]]) { const f = FG[n]; d = smin(d, cone(p, wide([0.512, 1.3205, z]), [f.j[0][0] - 0.001, f.j[0][1] - 0.0012, f.j[0][2]], r * fat, f.r[0] + 0.0014), 0.014); }
    d = smin(d, cone(p, wide([0.508, 1.3150, -0.004]), wide([0.533, 1.3050, 0.0165]), 0.0112 * fat, 0.0070 * fat), 0.013); return smin(d, cone(p, wide([0.530, 1.3110, 0.0115]), wide([0.549, 1.3175, 0.0045]), 0.0044, 0.0048), 0.012);
  }
  const joinSDF = (d, f, n) => smin(d, f, n === 'thumb' ? 0.008 : 0.0055);
  const stub = (p) => { const d = palmSDF(p); let f = d; for (const n of FN) { const F = FG[n], k = n === 'thumb' ? 1 : 0; f = Math.min(f, joinSDF(d, Math.max(fingerSDF(p, F) + 0.0003, dot(sub(p, F.j[k]), norm(sub(F.j[k + 1], F.j[k]))) - 0.0085), n)); } return Math.max(f, 0.414 - p[0]); };
  function weights(p, S = 'L_') {
    const h = smooth(0.456, 0.534, p[0]); if (p[0] < 0.505) return [[S + 'forearm', 1 - h], [S + 'hand', h]].filter((e) => e[1] > 1e-4);
    const ds = FN.map((n) => fingerSDF(p, FG[n])), m = Math.min(...ds), o = {}; let tot = 0; const put = (b, w) => { if (w > 1e-4) o[b] = (o[b] || 0) + w; };
    FN.forEach((n, i) => {
      const w = Math.exp(-(ds[i] - m) / 0.0011); if (w < 0.02) return; tot += w; const f = FG[n], th = n === 'thumb', along = (a, b) => dot(sub(p, f.j[a]), norm(sub(f.j[b], f.j[a]))), bis = (k) => dot(sub(p, f.j[k]), norm(add(norm(sub(f.j[k], f.j[k - 1])), norm(sub(f.j[k + 1], f.j[k])), 1)));
      const k1 = th ? smooth(-0.006, 0.014, along(0, 1)) * smooth(0.013, 0.003, ds[i]) : smooth(-0.0075, 0.0075, along(0, 1)), k2 = smooth(-0.0062, 0.0062, bis(1)), k3 = smooth(-0.0052, 0.0052, bis(2));
      put(S + 'hand', w * (1 - k1)); put(S + n + '1', w * k1 * (1 - k2)); put(S + n + '2', w * k1 * k2 * (1 - k3)); put(S + n + '3', w * k1 * k2 * k3);
    });
    const e = Object.entries(o).map(([b, w]) => [b, (w / tot) * h]); if (h < 1) e.push([S + 'forearm', 1 - h]); return e;
  }
  for (const [s, m] of [['L_', 1], ['R_', -1]]) for (const n of FN) { let p = s + 'hand'; for (let i = 0; i < 3; i++) { const q = out(FG[n].j[i]); rig.bone(s + n + (i + 1), p, [q[0] * m, q[1], q[2]]); p = s + n + (i + 1); } }
  const skin = toon({ name: 'hands_skin', kind: 'skin', color: PAL.skin, soft: 0.085, recv: 0.45, shade: '#efc6b9', shade2: '#dfa9a2' });
  /** 在漣月手的座標算好蒙皮、顏色與明暗，再搬到體格的腕上，左右各一 */
  const both = (g, o) => {
    const P = g.attributes.position, n = P.count, sk = [], co = [], sh = []; for (let i = 0; i < n; i++) { const p = [P.getX(i), P.getY(i), P.getZ(i)], N = g.attributes.normal; sk.push(typeof o.skin === 'function' ? o.skin(p) : [[o.skin, 1]]); co.push(o.color(p)); sh.push(1 - 0.07 * smooth(-0.2, -0.9, N.getY(i)) * smooth(0.50, 0.53, p[0])); P.setXYZ(i, ...out(p)); }
    const r = { name: o.name, outlineScale: o.outlineScale ?? 0.85, skin: (p, i) => sk[i], color: (p, i) => co[i], shade: (p, i) => sh[i] }; rig.add(g, skin, r); rig.add(kit.mirrorX(g), skin, { ...r, skin: (p, i) => sk[i].map(([b, w]) => [kit.swapLR(b), w]) });
  };
  const tint = (p) => { let k = 0; for (const n of FN) { const f = FG[n]; k = Math.max(k, 0.45 * smooth(0.012, 0.002, Math.hypot(...sub(p, f.j[3])))); if (n !== 'thumb') k = Math.max(k, 0.26 * smooth(0.0085, 0.002, Math.hypot(...sub(p, add(f.j[0], [0, 1, 0], 0.005)))), 0.20 * smooth(0.0065, 0.002, Math.hypot(...sub(p, add(f.j[1], [0, 1, 0], 0.004))))); } return [1, lerp(1, 0.80, k), lerp(1, 0.76, k)]; };
  both(await kit.fromSDFLazy(rest, stub, [[0.405, 1.278, -0.056], [0.584, 1.350, 0.042]], 0.0053, { normalEps: 0.0016 }), { name: 'arms_skin', skin: weights, color: tint });
  for (const n of FN) {
    await rest(); const f = FG[n], k0 = n === 'thumb' ? 1 : 0, J = f.j.slice(k0), d0 = norm(sub(J[1], J[0])), dl = norm(sub(f.j[3], f.j[2])), F = (p) => joinSDF(palmSDF(p), fingerSDF(p, f), n);
    const c = kit.curve([add(J[0], d0, -0.004), ...J]), nu = 8, nv = 14, VC = 10 / 14, refUp = n === 'thumb' ? [0.25, 0.75, 0.62] : [0, 1, 0];
    const g = kit.grid((u, v) => {
      const cap = Math.max(0, (v - VC) / (1 - VC)), tt = Math.min(v / VC, 1), T = c.tangent(tt).normalize().toArray(), B = norm(cross(refUp, T)), U = cross(T, B), a = u * Math.PI * 2;
      let d = add(add([0, 0, 0], B, Math.cos(a)), U, Math.sin(a)); if (cap > 0) { const e = Math.min(cap, 0.985) * Math.PI / 2; d = add(d.map((q) => q * Math.cos(e)), dl, Math.sin(e)); }
      const o = c(tt).toArray(), lim = cap > 0 ? 0.02 : 0.0115; let s = 0; for (let i = 0; i < 14; i++) { const q = F(add(o, d, s)); if (q > -1e-5) break; s = Math.min(s - q, lim); } return add(o, d, s);
    }, nu, nv, { closedU: true });
    const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, ...anat.grad(F, [P.getX(i), P.getY(i), P.getZ(i)], 0.0014).n); both(g, { name: 'arms_skin', skin: weights, color: tint });
    const L = n === 'pinky' ? 0.0066 : 0.0078, w = f.r[3] * 1.18; let up = norm(refUp); up = norm(add(up, dl, -dot(up, dl))); const sd = cross(up, dl);
    both(kit.grid((u, v) => { const s = u * 2 - 1, e = 1 - 0.42 * Math.pow(Math.abs(v * 2 - 1), 3.6), o = add(add(f.j[3], dl, -0.0054 + L * v), sd, s * w * e); let h = 0.0095; for (let i = 0; i < 12; i++) { const q = F(add(o, up, h)); if (q < 1e-5) break; h -= q; } return add(o, up, Math.max(h, -0.001) + 0.00035); }, 3, 4, { flip: true }), { name: 'arms_nail', skin: `L_${n}3`, color: () => [1.0, 0.86, 0.84], outlineScale: 0 });
  }
  return { fingers: FN };
}
