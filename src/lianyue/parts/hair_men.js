// 男性髮型（暫用）：上半梳攏成頂髻、加一枚小冠，下半披背；兩側留一長一短的鬢髮。之後由正式髮型取代，介面不變：
//   build(ctx) 依 ctx.only 分款；頭形取自 ctx.anat.headSDF 與 ctx.form；骨鏈名以 hair_ 開頭（沿用 springs.js 的手感表）。
export async function build(ctx) {
  const { GX, rig, kit, anat, toon, PAL, form, chainW, rest } = ctx, { lerp, clamp, smooth, ease } = kit, PI = Math.PI, DY = form.headDy, HL = form.face.spec.hairline, child = form.stage === 'child'; void child;
  const cH = new GX.Color(PAL.hair), cT = new GX.Color(PAL.hairTip), tip = [cT.r / cH.r, cT.g / cH.g, cT.b / cH.b], tint = (k) => tip.map((v) => lerp(1, v, k));
  const SH = { shade: '{ float s = smoothstep(.30,.95,vShade); base *= mix(vec3(.52,.55,.66), vec3(1.), s); vec3 hv = normalize(vW - uHeadC); float b = exp(-pow((hv.y-.50+.05*sin(vUv.x*37.))/.075, 2.)); extra += vec3(.16,.19,.27)*b*s*step(.2,hv.y)*lit; }', fpars: 'uniform vec3 uHeadC;' };
  const mat = toon({ name: 'hmen_hair', kind: 'hair', tint: 'hair', color: PAL.hair, spec: '#000000', recv: 0, soft: 0.10, rim: 0.4, side: GX.DoubleSide, hook: SH }), silver = toon({ name: 'hmen_silver', kind: 'metal', tint: 'silver', color: '#cfd6e2', line: '#4e5468' });
  const H = form.anat.HEAD, C = [0, H.c[1] + 0.004, H.c[2]], f = anat.headSDF, nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  const out = (d, off) => { const o = C.map((v, i) => v + d[i] * 0.30), h = anat.hit(o, d.map((v) => -v), off, f, 0.3); return h ? h.p : C.map((v, i) => v + d[i] * 0.09); };
  /* 梳攏的髮帽：以束髮點為極點 */
  const P0 = nrm([0, 0.90, -0.44]), E1 = nrm([0, 0.44, 0.90]), dir = (a, s) => [Math.sin(a) * Math.sin(s), P0[1] * Math.cos(s) + E1[1] * Math.cos(a) * Math.sin(s), P0[2] * Math.cos(s) + E1[2] * Math.cos(a) * Math.sin(s)];
  const K = HL.up, T = HL.temple, edge = ease([[0, 1.6125 + K], [0.07, 1.6145 + K], [0.16, 1.6130 + K + T], [0.23, 1.6040 + K + T], [0.29, 1.5880 + T * 0.6], [0.36, 1.5640], [0.42, 1.5440], [0.475, 1.5180], [0.52, 1.5230], [0.575, 1.5240], [0.615, 1.4960], [0.67, 1.4760], [0.80, 1.4640], [1, 1.4660]]);
  const NA = 120, lim = Array.from({ length: NA + 1 }, (_, i) => { const a = i / NA * PI; for (let s = 0.35; s < 2.95; s += 0.012) { const p = out(dir(a, s), 0); if (p[1] - DY < edge(Math.atan2(Math.abs(p[0]), p[2] - C[2]) / PI)) return s; } return 2.95; });
  const sM = (a) => { const x = Math.min(Math.abs(a), PI) / PI * NA, i = Math.min(NA - 1, Math.floor(x)); return lerp(lim[i], lim[i + 1], x - i); }; await rest();
  const groove = (a) => { const q = a * 11 + 0.7 * Math.sin(a * 5 + 1) + 0.4 * Math.sin(a * 13), r = a * 29 + Math.sin(a * 7); return 0.72 * Math.pow(Math.abs(Math.sin(q)), 0.7) + 0.28 * Math.abs(Math.sin(r)); };
  const cap = kit.grid((u, v) => { const a = (u - 0.5) * 2 * PI, s = lerp(0.10, sM(a), v), g = groove(a), e = smooth(1, 0.90, v); return out(dir(a, s), 0.0012 + 0.0068 * Math.pow(e, 0.7) * smooth(0, 0.2, v + 0.1) + 0.0030 * g * smooth(0, 0.15, v) * (0.25 + 0.75 * e)); }, 150, 26, { closedU: true });
  rig.add(cap, mat, { name: 'hair_cap', skin: 'head', shade: (p, i, uv) => 0.35 + 0.65 * groove((uv[0] - 0.5) * 2 * PI), outlineScale: 0.8 }); await rest();
  /* 頂髻與小冠 */
  const top = out(P0, 0.004), at = (h, x = 0, z = 0) => [x + top[0], top[1] + P0[1] * h - P0[2] * z, top[2] + P0[2] * h + P0[1] * z], up = P0;
  const bun = kit.grid((u, v) => { const a = u * 2 * PI, r = 0.0235 * Math.pow(Math.sin(PI * clamp(0.10 + v * 0.90)), 0.6) * (1 + 0.07 * Math.sin(a * 7 + v * 5)); return at(-0.004 + 0.046 * v, Math.sin(a) * r, Math.cos(a) * r); }, 30, 14, { closedU: true });
  rig.add(bun, mat, { name: 'hair_bun', skin: 'head', shade: (p, i, uv) => 0.5 + 0.5 * Math.abs(Math.sin(uv[0] * 22 + uv[1] * 2.5)) });
  const crown = kit.grid((u, v) => { const a = u * 2 * PI, w = 0.0238 + 0.0022 * v; return at(0.004 + (0.013 + 0.009 * Math.pow(Math.max(0, Math.cos(a)), 3)) * v, Math.sin(a) * w, Math.cos(a) * w); }, 32, 4, { closedU: true });
  rig.add(crown, silver, { name: 'hair_crown', skin: 'head' }); rig.add(kit.tube([at(0.014, -0.052), at(0.014, 0), at(0.014, 0.052)], (t) => 0.0019 + 0.0012 * smooth(0.9, 1, t), { segs: 10, radial: 8 }), silver, { name: 'hair_pin', skin: 'head' }); void up; await rest();
  /* 髮束 */
  const Q = (x, y, off) => { const h = anat.hit([x, y + DY, 0.4], [0, 0, -1], off, f, 0.6); return h ? h.p : [x, y + DY, 0.02]; };
  const lock = (pts, w, th, sk, { k0 = 0, tw = 0, segs = 26, dark = 0 } = {}) => { const g = kit.strand(pts, { width: (t) => w * Math.pow(Math.max(0, 1 - Math.pow(t, 2.4)), 0.8) * lerp(0.55, 1, smooth(0, 0.18, t)), thick: (t) => th * Math.pow(Math.max(0, 1 - t * t), 0.5), out: (t, p) => { const q = [p.x - C[0], (p.y - C[1]) * 0.3, p.z - C[2]]; return q; }, segs, radial: 10, ridge: 0.35, twist: tw ? (t) => tw * t : null });
    rig.add(g, mat, { name: 'hair_lock', skin: sk, color: (p, i, uv) => tint(k0 * smooth(0.45, 1, uv[1])), shade: (p, i, uv) => (1 - dark) * (0.55 + 0.45 * Math.abs(Math.cos(uv[0] * 4 * PI + uv[1] * 1.2))) * lerp(0.75, 1, smooth(0, 0.15, uv[1])) }); };
  for (const s of [1, -1]) {
    const long = s > 0 ? 1 : 0.90, X = (x) => x * s;
    // 主鬢髮：由中分處揚起，沿額角彎下，垂在頰側
    const p = [Q(X(0.010), 1.6260, 0.004), Q(X(0.026), 1.6270, 0.014), Q(X(0.050), 1.6020, 0.015), [X(0.0720), 1.566 + DY, 0.046], [X(0.0790), 1.525 + DY, 0.043], [X(0.0760), 1.484 + DY, 0.042], [X(0.0710), 1.484 - 0.060 * long + DY, 0.050], [X(0.0735), 1.484 - 0.105 * long + DY, 0.056]];
    const C1 = rig.chain(`hair_${s > 0 ? 'L' : 'R'}_side`, 'head', p.slice(3), { stiffness: 0.30, damping: 0.25, gravity: 0.6, radius: 0.006, wind: 0.6 });
    const cw = (t) => chainW(C1, t), sk = (q, i, uv) => { const t = (uv[1] - 0.40) / 0.60; return t <= 0 ? [['head', 1]] : cw(clamp(t)); }; lock(p, 0.0098, 0.0034, sk, { k0: 0.5, segs: 40 });
    lock([Q(X(0.013), 1.6235, 0.003), Q(X(0.025), 1.6190, 0.011), Q(X(0.040), 1.5950, 0.012), Q(X(0.051), 1.5700, 0.010), Q(X(0.056), 1.5480, 0.007)], 0.0064, 0.0024, 'head', { k0: 0.3 });
    lock([Q(X(0.004), 1.6240, 0.003), Q(X(0.013), 1.6165, 0.010), Q(X(0.024), 1.5960, 0.010), Q(X(0.031), 1.5770, 0.008)], 0.0045, 0.0019, 'head', { k0: 0.25 });
    lock([Q(X(0.040), 1.6180, 0.004), Q(X(0.056), 1.6000, 0.010), [X(0.0785), 1.566 + DY, 0.028], [X(0.0835), 1.530 + DY, 0.026], [X(0.0800), 1.490 + DY, 0.030]], 0.0078, 0.0030, 'head', { k0: 0.3 });
  }
  /* 披背的長髮：五條骨鏈，兩層髮束 */
  const n = 5, y0 = 1.512 + DY, yE = form.joints.hips[1] + 0.10, J = form.joints, seg = 6, bz = (y) => { const [, , zb] = anat.torsoAt(clamp(y, J.hips[1], J.neck[1])); return zb - 0.022; }, line = (k, d) => Array.from({ length: seg + 1 }, (_, i) => { const t = i / seg, y = lerp(y0, yE + 0.05 * Math.abs(k) ** 2, t); return [k * lerp(0.062, 0.088, smooth(0, 0.5, t)), y, lerp(-0.070 + 0.030 * k * k, Math.min(bz(y), -0.095) + 0.022 * k * k, smooth(0, 0.32, t)) - d]; });
  const ch = Array.from({ length: n }, (_, i) => { const k = (i - (n - 1) / 2) / ((n - 1) / 2), name = `hair_back${i}`; const c = rig.chain(name, 'head', line(k, 0.004), { stiffness: 0.14, damping: 0.14, gravity: 0.9, radius: 0.012, lattice: 'hair_back', order: i, wind: 0.9 }); return (t) => chainW(c, t); });
  const m = 17; for (let i = 0; i < m; i++) { const k = (i / (m - 1)) * 2 - 1, c = (k + 1) / 2 * (n - 1), a = Math.min(n - 2, Math.floor(c)), w = c - a, L = line(k, 0.006 + 0.006 * (i % 2)).map((p, j) => [p[0] + 0.004 * Math.sin(i * 2.4 + j * 0.9), p[1] - (j === seg ? 0.02 * Math.sin(i * 1.7) : 0), p[2]]), r = [L[0][0] * 1.02, L[0][1] + 0.050, L[0][2] - 0.014 + 0.05 * Math.pow(Math.abs(k), 3)];
    lock([r, ...L], 0.0125, 0.0068, (p, j, uv) => { const t = clamp((uv[1] - 0.08) / 0.92), A = ch[a](t), B = ch[a + 1](t), o = []; for (const [b, q] of A) if (q * (1 - w) > 1e-3) o.push([b, q * (1 - w)]); for (const [b, q] of B) if (q * w > 1e-3) o.push([b, q * w]); o.sort((x, y) => y[1] - x[1]); return o.slice(0, 4); }, { k0: 1, segs: 34, dark: i % 2 ? 0 : 0.12 }); if (i % 4 === 3) await rest(); }
}
