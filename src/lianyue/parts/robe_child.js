// 童裝：全身包覆，領口貼頸合攏、長袖、長褲、布襪布鞋。不收腰、不做任何身形塑造。
//   c_duanhe 交領短褐：霜白裡領、石青短衣到大腿中段、袖口捲起一折露出曙色襯裡、布帶打結、膝上一塊補丁、胸前掛著太大的曦環
//   c_jiaao  夾襖束腳褲：白色交領衣外罩一件無袖夾襖，立領對襟、盤扣、袖襱與下襬滾一圈絨邊；褲腳束起
// 衣身與兩袖是同一個距離場，一次成形，肩與腋下沒有接縫。尺寸全部取自 ctx.anat 與關節。
export async function build(ctx) {
  const { GX, rig, kit, anat, toon, canvasTex, PAL, form, chainW, rest, only } = ctx, { lerp, clamp, smooth, ease } = kit, J = form.joints, PI = Math.PI, W = anat.bodyWeights, vest = only === 'c_jiaao', V3 = GX.Vector3;
  const sm2 = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, ell = (x, y, a, b) => (Math.hypot(x / a, y / b) - 1) * Math.min(a, b);
  const S = J.L_upperArm, WR = J.L_hand, yW = J.spine[1] + 0.002, hem = vest ? 0.562 : 0.578, q = (S[1] - J.hips[1]) / 0.398;
  /* 材質。布面只有色塊與少量繡紋：貼圖以 24 公分見方鋪在前襟左下，其餘是純色 */
  const dawn = (x, w) => { const k = w / 240, L = (x0, y0, x1) => { x.beginPath(); x.moveTo(x0 * k, y0 * k); x.lineTo(x1 * k, y0 * k); x.stroke(); }; x.fillStyle = PAL.teal; x.fillRect(0, 0, w, w); x.lineCap = 'round'; x.strokeStyle = PAL.gold; x.lineWidth = 1.5 * k; // 靜水上的晨光：半圓與三道長短線
    const cx = 172, cy = 212; x.beginPath(); x.arc(cx * k, cy * k, 13 * k, PI, 0); x.stroke(); x.beginPath(); x.arc(cx * k, cy * k, 8.5 * k, PI, 0); x.stroke(); L(cx - 26, cy + 1, cx + 26); L(cx - 15, cy + 5.5, cx + 20); L(cx - 20, cy + 10, cx + 8); for (const a of [-60, -30, 0, 30, 60]) { const r = a * PI / 180; x.beginPath(); x.moveTo((cx + Math.sin(r) * 16.5) * k, (cy - Math.cos(r) * 16.5) * k); x.lineTo((cx + Math.sin(r) * 21) * k, (cy - Math.cos(r) * 21) * k); x.stroke(); } };
  const bloom = (x, w) => { const k = w / 240; x.fillStyle = PAL.teal; x.fillRect(0, 0, w, w); x.lineCap = 'round'; const dot = (X, Y, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(X * k, Y * k, r * k, 0, 7); x.fill(); }; // 夾襖：一枝小白花
    x.strokeStyle = PAL.gold; x.lineWidth = 1.4 * k; x.beginPath(); x.moveTo(150 * k, 222 * k); x.bezierCurveTo(160 * k, 200 * k, 182 * k, 196 * k, 186 * k, 168 * k); x.stroke(); x.beginPath(); x.moveTo(166 * k, 204 * k); x.quadraticCurveTo(152 * k, 198 * k, 150 * k, 186 * k); x.stroke();
    for (const [X, Y, r] of [[187, 162, 7], [149, 180, 5.5], [177, 190, 5]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + X; dot(X + Math.cos(a) * r * 0.8, Y + Math.sin(a) * r * 0.8, r * 0.62, '#f4f4f1'); } dot(X, Y, r * 0.34, PAL.gold); } };
  const LINE = { side: GX.DoubleSide, recv: 0.5 }, white = toon({ name: 'kid_white', kind: 'silk', tint: 'A', color: '#f4f4f1', shade: '#cfd0e0', shade2: '#b3b4cc', spec: '#0c0c10', line: '#5a5670', ...LINE }), teal = toon({ name: 'kid_teal', kind: 'silk', tint: 'A', color: '#ffffff', map: canvasTex(512, 512, vest ? bloom : dawn), spec: '#0c0c10', line: '#26343c', ...LINE }),
    navy = toon({ name: 'kid_navy', kind: 'cloth', tint: 'A', color: PAL.navy, line: '#1e2230', ...LINE }), warm = toon({ name: 'kid_warm', kind: 'cloth', tint: 'hairband', color: '#4c5f9a', line: '#5a3a2c', ...LINE }), gold = toon({ name: 'kid_gold', kind: 'metal', tint: 'gold', color: PAL.gold }), jade = toon({ name: 'kid_jade', kind: 'jade', color: PAL.jade });
  const both = (g, m, o) => { rig.add(g, m, o); rig.add(kit.mirrorX(g), m, { ...o, skin: kit.mirrorSkin(o.skin) }); };

  /* ── 衣身與袖的距離場 ── */
  const loose = vest ? 0.008 : 0.010, zc = (y) => { const [, a, b] = anat.torsoAt(clamp(y, 0.63, 1.08)); return (a + b) / 2; };
  const flare = ease([[hem, 1], [yW - 0.03, 0.12], [yW + 0.02, 0]]), wave = (x, z, y, a) => a * smooth(yW - 0.05, hem, y) * (Math.sin(Math.atan2(x, z) * 9 + 0.8) + 0.5 * Math.sin(Math.atan2(x, z) * 5 - 1));
  const skirt = (p, off, open) => { const y = clamp(p[1], hem - 0.02, 0.9), f = flare(y), w = 0.099 + off + open * f, d = 0.069 + off + open * 0.92 * f; return ell(p[0], p[2] - zc(0.72) * 1, w, d) - wave(p[0], p[2], y, 0.0035); };
  const trunk = (p, off, open) => { const k = smooth(yW - 0.035, yW + 0.035, p[1]); return k <= 0 ? skirt(p, off, open) : k >= 1 ? anat.torsoSDF(p) - off : lerp(skirt(p, off, open), anat.torsoSDF(p) - off, k); };
  const xc = WR[0] - 0.030, slackW = ease([[0.05, 0.010], [0.14, 0.013], [0.27, 0.017], [0.36, 0.021], [0.45, 0.022]]);
  const sleeve = (p, k = 0) => { const ax = Math.abs(p[0]), x = clamp(ax, 0.05, xc), [cy, cz, ry, rz] = anat.armAt(x), w = slackW(x) + k, fold = 0.0018 * smooth(0.13, 0.19, ax) * Math.sin(ax * 118 + 1.6 * Math.sin(Math.atan2(p[1] - cy, p[2] - cz) + 0.5)) * (0.35 + 0.65 * Math.exp(-(((ax - 0.275) / 0.05) ** 2)) + 0.4 * Math.exp(-(((ax - 0.36) / 0.03) ** 2))); const d = ell(p[1] - cy + 0.35 * w - 0.003, p[2] - cz, ry + w, rz + w) - fold; return ax > xc ? Math.max(d, ax - xc) : ax < 0.05 ? Math.hypot(Math.max(d, 0), 0.05 - ax) : d; };
  const yT = (p) => { const a = Math.atan2(p[0], p[2] + 0.012), c = Math.cos(a); return c > 0 ? lerp(1.079, 1.038, Math.pow(c, 1.8)) : lerp(1.079, 1.088, -c); };
  const coat = (p) => sm2(trunk(p, loose, 0.026), sleeve(p), 0.034), hole = (p, R) => Math.min(p[1] - yT(p), R - Math.hypot(p[0], p[2] + 0.014)), shirt = (p) => Math.max(coat(p), hole(p, 0.056), (vest ? 0.655 : hem) - p[1]);
  const armSkin = (p) => { const ax = Math.abs(p[0]), k = smooth(0.098, 0.150, ax); return W([p[0], lerp(p[1], Math.max(p[1], S[1] - 0.026 * q), k), p[2]]); };
  const legs = (p) => { if (p[1] > J.hips[1] + 0.02) return armSkin(p); const k = smooth(J.hips[1] + 0.02, hem + 0.02, p[1]) * 0.92, l = smooth(-0.05, 0.05, p[0]); return [['hips', 1 - k], ['L_thigh', k * l], ['R_thigh', k * (1 - l)]].filter((e) => e[1] > 1e-3); };
  const uvOf = (p) => [0.5 + p[0] / 0.24 * (p[2] > -0.02 ? 1 : 0) - (p[2] > -0.02 ? 0 : 0.5), (p[1] - 0.565) / 0.24], ao = (p) => 1 - 0.22 * Math.exp(-(((p[1] - yW) / 0.030) ** 2)) * (Math.abs(p[0]) < 0.13 ? 1 : 0) - 0.30 * Math.exp(-(((Math.abs(p[0]) - 0.115) / 0.020) ** 2)) * smooth(1.02, 0.985, p[1]) * smooth(0.90, 0.95, p[1]);
  const box = [[-xc - 0.012, hem - 0.012, -0.135], [xc + 0.012, 1.104, 0.135]];
  rig.add(await kit.fromSDFLazy(rest, shirt, box, 0.0078, { normalEps: 0.0022, uvOf }), vest ? white : teal, { name: 'kid_coat', skin: legs, shade: ao, lod: 0.7 }); await rest();

  /* ── 交領：左襟壓右襟，貼著頸根合攏 ── */
  const top = (p) => trunk(p, loose + (vest ? 0.0085 : 0), vest ? 0.036 : 0.026), nape = (p) => sm2(anat.neckSDF(p) - 0.0045, top(p), 0.024), on = (p, off) => anat.project(p, off, p[1] > 1.0 ? nape : top, 6), neckPts = (s, end) => [[0, 1.0960, -0.050], [0.021 * s, 1.0945, -0.045], [0.037 * s, 1.0880, -0.026], [0.040 * s, 1.0780, 0.000], [0.033 * s, 1.0620, 0.025], [0.016 * s, 1.0410, 0.046], ...end];
  const lapel = (pts, w0, w1, off, m, nm, n = 40, t0 = 0) => { const c = kit.curve(pts.map((p) => on(p, off).p)), g = kit.shell((u, v) => { const t = lerp(t0, 1, v), a = on(c(t).toArray(), off), T = c.tangent(t), N = new V3(...a.n), side = N.clone().cross(T).normalize(), k = lerp(w0, w1, u); return new V3(...on([a.p[0] + side.x * k, a.p[1] + side.y * k, a.p[2] + side.z * k], off).p); }, 4, n, { thickness: 0.0022 }); rig.add(g, m, { name: nm, skin: armSkin }); };
  const cross = (s) => vest ? [[0.0045 * s, 1.030, 0.052]] : (s > 0 ? [[-0.012, 1.010, 0.062], [-0.046, 0.950, 0.075], [-0.072, 0.880, 0.070], [-0.086, 0.822, 0.055]] : [[0.004, 1.022, 0.058], [0.014, 1.002, 0.066]]);
  const LW = 0.0125;
  for (const s of [-1, 1]) { // 右襟在下、左襟在上；裡領比外領高出一線
    const lift = s > 0 ? 0.0028 : 0; lapel(neckPts(s, cross(s)), -LW * 0.95 * s, LW * 0.95 * s, 0.0032 + lift, vest ? navy : white, 'kid_collar'); if (!vest) lapel(neckPts(s, cross(s)), LW * 0.62 * s, LW * 1.55 * s, 0.0052 + lift, navy, 'kid_collar_edge'); await rest(); }
  /* 頸根圍一圈裡領，俯視時看不到縫 */
  rig.add(kit.shell((u, v) => { const a = (u - 0.5) * 2 * PI, c = Math.cos(a), y = lerp(c > 0 ? lerp(1.070, 1.036, Math.pow(c, 1.6)) : lerp(1.070, 1.076, -c), c > 0 ? lerp(1.0885, 1.0560, Math.pow(c, 1.6)) : lerp(1.0885, 1.0965, -c), v); const k = 0.0310 + lerp(0.0075, 0.0042, v); return new V3(Math.sin(a) * k, y, -0.014 + c * k + lerp(0.004, 0, v) * Math.max(c, 0)); }, 40, 4, { thickness: 0.002, closedU: true }), white, { name: 'kid_inner_collar', skin: armSkin }); await rest();

  /* ── 袖口：捲起一折（短褐露出曙色襯裡；夾襖用同色布邊） ── */
  const ring = (x0, x1, e, bulge, m, nm, nv = 6) => both(kit.shell((u, v) => { const x = lerp(x0, x1, v), [cy, cz, ry, rz] = anat.armAt(Math.min(x, xc)), w = slackW(x), a = u * 2 * PI, k = w + e + bulge * Math.sin(PI * v) + 0.0008 * Math.sin(a * 3 + x * 60); return new V3(x, cy - 0.35 * w + 0.003 + Math.sin(a) * (ry + k), cz + Math.cos(a) * (rz + k)); }, 28, nv, { thickness: 0.0026, closedU: true, flip: true }), m, { name: nm, skin: armSkin });
  ring(xc - 0.046, xc + 0.013, 0.0042, 0.0012, vest ? teal : warm, 'kid_cuff'); if (!vest) ring(xc - 0.050, xc - 0.042, 0.0056, 0.0010, white, 'kid_cuff_edge', 2); await rest();

  /* ── 下襬滾邊 ── */
  const hoop = (f, y0, y1, off, m, nm, sk = legs, nu = 72, nv = 4, th = 0.0026) => rig.add(kit.shell((u, v) => { const a = (u - 0.5) * 2 * PI; return new V3(...anat.around(lerp(y0, y1, v), a, off, f, 0, zc(0.75)).p); }, nu, nv, { thickness: th, closedU: true }), m, { name: nm, skin: sk });
  if (!vest) hoop(top, hem - 0.012, hem + 0.014, 0.0030, navy, 'kid_hem');

  /* ── 夾襖 ── */
  if (vest) {
    const vt = (p) => sm2(trunk(p, loose + 0.0080, 0.036), sleeve(p, 0.0080), 0.034) - 0.0022 * Math.pow(Math.abs(Math.cos((p[1] - 0.60) * 62)), 0.6) * smooth(1.04, 1.0, p[1]), arm0 = 0.100;
    const cut = (p) => Math.max(vt(p), hem - 0.008 - p[1], hole(p, 0.056), Math.min(Math.abs(p[0]) - arm0, p[1] - 0.940));
    rig.add(await kit.fromSDFLazy(rest, cut, [[-0.165, hem - 0.018, -0.135], [0.165, 1.100, 0.138]], 0.0078, { normalEps: 0.0022, uvOf }), teal, { name: 'kid_vest', skin: legs, shade: (p) => 1 - 0.16 * Math.pow(1 - Math.abs(Math.cos((p[1] - 0.60) * 62)), 3) * smooth(1.04, 1.0, p[1]), lod: 0.7 }); await rest();
    const fur = (pts, r, nm, closed = false) => rig.add(kit.tube(kit.curve(pts, closed), (t) => r * (0.94 + 0.12 * Math.sin(t * 173) + 0.10 * Math.sin(t * 97 + 1)), { segs: Math.round(pts.length * 5), radial: 8, closed, cap: !closed }), white, { name: nm, skin: legs, shade: (p, i, uv) => 0.86 + 0.14 * Math.sin(uv[1] * 260) });
    { const n = 30, P = []; for (let i = 0; i < n; i++) { const a = (i / n - 0.5) * 2 * PI; P.push(anat.around(hem - 0.004, a, 0.001, vt, 0, zc(0.75)).p); } fur(P, 0.0085, 'kid_fur', true); }
    for (const s of [1, -1]) { const n = 16, P = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, o = [arm0 * s, 1.000 + 0.004, -0.018], d = [0, Math.sin(a), Math.cos(a)], h = (() => { let t = 0.12; for (let k = 0; k < 60; k++) { const p = [o[0], o[1] + d[1] * t, o[2] + d[2] * t], f = coat(p) - 0.004; if (Math.abs(f) < 2e-4) break; t -= f * 0.6; } return t; })(); const lo = Math.max(0, -d[1]); P.push([o[0] + s * lerp(0.004, 0.016, lo), o[1] + d[1] * lerp(h, 0.064, lo), o[2] + d[2] * h]); } if (s < 0) P.reverse(); rig.add(kit.tube(kit.curve(P, true), (t) => 0.0056 * (0.94 + 0.12 * Math.sin(t * 131) + 0.1 * Math.sin(t * 71)), { segs: 84, radial: 8, closed: true, cap: false }), white, { name: 'kid_fur', skin: armSkin, shade: (p, i, uv) => 0.86 + 0.14 * Math.sin(uv[1] * 200) }); await rest(); }
    const mid = [1.036, 1.018, 0.99, 0.94, 0.88, 0.82, 0.76, 0.70, 0.64, hem + 0.004].map((y) => anat.hitFront(0, y, 0.0012, vt)).map((h) => h.p); fur(mid, 0.0062, 'kid_fur');
    for (const y of [0.985, 0.925, 0.865]) for (const s of [1, -1]) { const at = (x, dy, o = 0.0045) => anat.hitFront(x * s, y + dy, o, vt).p, L = [at(0.003, 0), at(0.012, 0.0022), at(0.021, 0.0062), at(0.028, 0.0030), at(0.026, -0.0036), at(0.018, -0.0040), at(0.012, -0.0010)]; rig.add(kit.tube(kit.curve(L), 0.0018, { segs: 26, radial: 6 }), navy, { name: 'kid_frog', skin: armSkin }); if (s > 0) rig.add(kit.bead(anat.hitFront(0, y, 0.0100, vt).p, 0.0046, 10), jade, { name: 'kid_button', skin: armSkin }); } await rest();
  }

  /* ── 腰帶：一條布帶打個結，兩條尾巴會飄。夾襖不繫腰帶 ── */
  if (!vest) {
    const by = yW - 0.004; hoop(top, by - 0.017, by + 0.017, 0.0050, navy, 'kid_belt', legs, 60, 4, 0.004); hoop(top, by - 0.0025, by + 0.0025, 0.0078, white, 'kid_belt_line', legs, 60, 1, 0.0012);
    const kp = anat.hitFront(0.046, by, 0.012, top), knot = kit.xf(new GX.SphereGeometry(1, 14, 10), { s: [0.0125, 0.0135, 0.0085] }); rig.add(kit.place(knot, kp.p, kp.n), navy, { name: 'kid_knot', skin: 'spine' });
    for (const [i, x, l] of [[0, 0.040, 0.128], [1, 0.054, 0.150]]) { const pts = Array.from({ length: 5 }, (_, k) => { const y = by - 0.008 - l * k / 4, h = anat.hitFront(x + 0.010 * (i ? 1 : -0.4) * k / 4, y, 0.0085 + 0.002 * i, top); return h.p; }), C = rig.chain(`skirt_knotrib${i}`, 'hips', pts, { stiffness: 0.12, damping: 0.2, gravity: 0.8, radius: 0.006 }); rig.add(kit.ribbon(pts, [1, 0, -0.25], (t) => 0.0088 + 0.0035 * t, { segs: 14, nu: 2, thickness: 0.0022, bulge: 0.0012 }), navy, { name: 'kid_belt_tail', skin: (p, k, uv) => (uv[1] < 0.03 ? [['hips', 1]] : chainW(C, uv[1])) }); }
    await rest();
    /* 曦環：缺口玉環，紅褐細繩掛在胸前，在孩子身上顯得太大 */
    const rc = anat.hitFront(0.006, 0.915, 0.0145, top).p, R = 0.0205, gap = 0.36, cord = (s) => [[0.041 * s, 1.092, -0.030], [0.044 * s, 1.076, 0.004], [0.036 * s, 1.050, 0.034], [0.024 * s, 1.005, 0.062], [0.010 * s + 0.004, 0.958, 0.074]].map((p, i) => on(p, i ? 0.0105 : 0).p).concat([[rc[0] + 0.002 * s, rc[1] + R + 0.002, rc[2]]]);
    const C = rig.chain('acc_jade', 'chest', [[rc[0], rc[1] + R + 0.030, rc[2] - 0.004], [rc[0], rc[1] + R, rc[2]], [rc[0], rc[1] - R, rc[2]]], { stiffness: 0.5, damping: 0.3, gravity: 1, radius: 0.006, wind: 0.15 });
    for (const s of [1, -1]) rig.add(kit.tube(kit.curve(cord(s)), 0.0014, { segs: 24, radial: 6 }), warm, { name: 'kid_cord', color: () => [0.62, 0.42, 0.36], skin: (p) => { const t = clamp((rc[1] + R + 0.030 - p[1]) / 0.030); return t <= 0 ? armSkin(p) : [['chest', 1 - t], [C.bones[0], t]].filter((e) => e[1] > 1e-3); } });
    const a0 = -PI / 2 - 0.55, ringG = kit.tube((() => { const c = kit.curve(Array.from({ length: 25 }, (_, i) => { const a = a0 + gap + (2 * PI - 2 * gap) * i / 24; return [rc[0] + Math.cos(a) * R * 0.80, rc[1] + Math.sin(a) * R * 0.80, rc[2]]; })); return c; })(), (t) => [0.0030, 0.0062], { segs: 44, radial: 10, up: (t, p) => [p.x - rc[0], p.y - rc[1], 0] });
    rig.add(ringG, jade, { name: 'kid_ring', skin: C.bones[1] }); for (const s of [1, -1]) { const a = a0 + s * gap; rig.add(kit.bead([rc[0] + Math.cos(a) * R * 0.80, rc[1] + Math.sin(a) * R * 0.80, rc[2]], 0.0044, 8), gold, { name: 'kid_ring_cap', skin: C.bones[1] }); } await rest();
  }

  /* ── 長褲 ── */
  const yA = J.L_foot[1], y1 = 0.705, puff = ease(vest ? [[yA + 0.004, 0.0045], [yA + 0.020, 0.0085], [yA + 0.055, 0.0200], [0.24, 0.0170], [0.375, 0.0140], [0.55, 0.0100], [0.61, 0.0050], [y1, 0.0040]] : [[yA - 0.010, 0.0160], [yA + 0.05, 0.0150], [0.24, 0.0120], [0.375, 0.0130], [0.55, 0.0100], [0.61, 0.0050], [y1, 0.0040]]);
  const yB = vest ? yA + 0.004 : yA - 0.010, leg = (a, y, e = 0) => { const [cx, cz, rx, rz] = anat.legAt(y), w = puff(y) + e, c = Math.cos(a), s = Math.sin(a), kn = Math.exp(-(((y - 0.360) / 0.040) ** 2)), an = Math.exp(-(((y - (vest ? 0.128 : 0.105)) / 0.030) ** 2)), f = 0.0017 * (kn * smooth(-0.2, 0.5, -s) + an) * Math.sin(y * 210 + 1.5 * Math.sin(a + (y > 0.2 ? 0 : 2))) + 0.0012 * Math.sin(a * 4 + y * 22) * smooth(0.60, 0.40, y); return [cx + c * (rx + w + f), y, cz + s * (rz + w + f) - 0.004 * smooth(0.30, 0.15, y)]; };
  both(kit.grid((u, v) => leg(u * 2 * PI, lerp(yB, y1, Math.pow(v, 0.9))), 28, 46, { closedU: true, flip: true }), navy, { name: 'kid_trouser', skin: (p) => W([Math.max(p[0], 0.021), vest ? p[1] : Math.max(p[1], yA + 0.075), p[2]]), shade: (p) => 1 - 0.12 * smooth(0.60, 0.68, p[1]) }); await rest();
  if (vest) both(kit.shell((u, v) => { const a = u * 2 * PI, [cx, cz, rx, rz] = anat.legAt(yA + 0.014), k = 0.0100 + 0.0012 * Math.sin(PI * v); return new V3(cx + Math.cos(a) * (rx + k), lerp(yA + 0.004, yA + 0.024, v), cz - 0.004 + Math.sin(a) * (rz + k)); }, 24, 3, { thickness: 0.003, closedU: true, flip: true }), warm, { name: 'kid_ankle', skin: (p) => W(p) });
  else { both(kit.shell((u, v) => { const p = leg(u * 2 * PI, lerp(yB - 0.002, yB + 0.012, v), 0.0022); return new V3(...p); }, 28, 2, { thickness: 0.0024, closedU: true, flip: true }), teal, { name: 'kid_leg_edge', skin: (p) => W([p[0], yA + 0.075, p[2]]) });
    // 右膝補丁：一塊斜貼的方布，四邊縫線
    const pc = [0.375 + 0.012, PI / 2 + 0.10], P = (u, v, e) => { const s = (u - 0.5) * 0.050, t = (v - 0.5) * 0.050, c = 0.98, n = 0.19, X = s * c - t * n, Y = s * n + t * c; return leg(pc[1] - X / 0.054, pc[0] + Y, e); }; const g = kit.shell((u, v) => new V3(...P(u, v, 0.0022)), 6, 6, { thickness: 0.0016 }); rig.add(kit.mirrorX(g), teal, { name: 'kid_patch', skin: kit.mirrorSkin((p) => W(p)) });
    for (let e = 0; e < 4; e++) for (let i = 0; i < 4; i++) { const t = (i + 0.5) / 4, a = [[t, 0.08], [t, 0.92], [0.08, t], [0.92, t]][e], d = 0.055, A = e < 2 ? [a[0] - d, a[1]] : [a[0], a[1] - d], B = e < 2 ? [a[0] + d, a[1]] : [a[0], a[1] + d], s = kit.tube(kit.curve([P(...A, 0.0034), P(...a, 0.0040), P(...B, 0.0034)]), 0.0007, { segs: 3, radial: 4 }); rig.add(kit.mirrorX(s), white, { name: 'kid_stitch', skin: kit.mirrorSkin((p) => W(p)), outline: false, lod: 0.2 }); } }
  await rest();

  /* ── 布襪與布鞋：圓頭、白底、一條橫帶 ── */
  const A = J.L_foot, T = J.L_toeEnd, zh = form.foot.heelZ - 0.014, zt = T[2] + 0.014, L = zt - zh, footSkin = (p) => { const w = smooth(J.L_toe[2] - 0.018, J.L_toe[2] + 0.018, p[2]); return [['L_foot', 1 - w], ['L_toe', w]].filter((e) => e[1] > 1e-3); };
  const half = (k) => (0.0225 + 0.0085 * smooth(0.25, 0.68, k)) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k * 2 - 1), k > 0.5 ? 4.2 : 3.2)), 0.42), axis = (k) => lerp(A[0], T[0] + 0.002, k) + 0.003 * Math.sin(PI * k), up = (k) => 0.004 * smooth(0.82, 1, k), kOf = (t) => 0.5 - 0.5 * Math.cos(PI * lerp(0.03, 0.97, t));
  both(kit.shell((u, v) => { const k = kOf(v), x = (u * 2 - 1), w = half(k) + 0.0030; return new V3(axis(k) + x * w, 0.0052 + up(k), zh + L * k); }, 6, 24, { thickness: 0.0092, flip: true }), white, { name: 'kid_sole', skin: footSkin });
  const hgt = ease([[0, 0.036], [0.10, 0.046], [0.32, 0.048], [0.50, 0.040], [0.72, 0.026], [0.90, 0.019], [1, 0.010]]);
  both(kit.grid((u, v) => { const k = kOf(v), a = PI * u, w = half(k) + 0.0006, c = Math.cos(a), s = Math.sin(a), h = hgt(k) * Math.pow(clamp((1 - k) / 0.10 + 0.25), 0.5); return [axis(k) - Math.sign(c) * Math.pow(Math.abs(c), 0.72) * w, 0.0085 + up(k) + h * Math.pow(s, 0.62), zh + L * k]; }, 16, 26, { flip: true }), vest ? teal : navy, { name: 'kid_shoe', skin: footSkin, shade: (p) => 1 - 0.18 * smooth(0.020, 0.009, p[1]) });
  both(kit.tube(kit.curve([0.0, 0.25, 0.5, 0.75, 1].map((t) => { const a = PI * t, k = 0.50, w = half(k) + 0.0022, c = Math.cos(a), s = Math.sin(a); return [axis(k) - Math.sign(c) * Math.pow(Math.abs(c), 0.72) * w, 0.010 + (hgt(k) + 0.0018) * Math.pow(s, 0.62), zh + L * (k - 0.02 * s)]; })), [0.0018, 0.0050], { segs: 16, radial: 8, up: (t, p) => [p.x - axis(0.5), p.y - 0.01, 0.2] }), warm, { name: 'kid_strap', skin: 'L_foot' });
  if (vest) both(kit.bead([axis(0.88), 0.034, zh + L * 0.86], 0.0095, 10), warm, { name: 'kid_pom', skin: 'L_toe' });
  both(kit.shell((u, v) => { const a = u * 2 * PI, y = lerp(0.034, yA + 0.020, v), k = smooth(0.034, yA, y); return new V3(A[0] + Math.cos(a) * lerp(0.0265, 0.0310, k), y, lerp(-0.021, A[2], k) + Math.sin(a) * lerp(0.0345, 0.0345, k)); }, 20, 4, { thickness: 0.002, closedU: true, flip: true }), white, { name: 'kid_sock', skin: 'L_foot' });
}
