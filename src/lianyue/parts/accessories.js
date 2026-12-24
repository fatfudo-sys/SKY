// 飾品：髮簪(雲鳳頭+長針)與吊飾、髻前蓮花冠、腦後鏤空金飾、領口盤扣、腰封中國結、發光玉佩組。
// 做法：每件先在「平面局部座標」(XY 平面、朝 +Z) 以管/片/倒角刻面堆疊，再貼到身體或頭髮表面。
/** 依 ctx.only 只建髮飾（'hair'）或衣飾（'outfit'）；未指定則全部 */
export async function build(ctx) {
  const { rest } = ctx; // 讓出畫面：做滿幾毫秒就等下一幀（見 character.js）
  const { GX, rig, anat, kit, PAL, toon, shared, G } = ctx;
  const { lathe, xf, merge, place, lerp, clamp, smooth } = kit;
  const V3 = GX.Vector3, PI = Math.PI, Z = [0, 0, 1];

  /* ───────── 輕量版幾何（控制面數與時間）───────── */
  const curve = (pts, closed = false) => { const c = new GX.CatmullRomCurve3(pts.map(kit.v3), closed, 'centripetal'); c.arcLengthDivisions = Math.max(36, pts.length * 6); const f = (t) => c.getPointAt(clamp(t)); f.tangent = (t) => c.getTangentAt(clamp(t)); return f; };
  const blunt = (r) => [0, 1].some((t) => { const q = typeof r === 'function' ? r(t) : r; return Math.max(...[q].flat()) > 4e-4; }); // 收尖的端點不必封口
  const tube = (p, r, o = {}) => kit.tube(typeof p === 'function' ? p : curve(p, o.closed), r, { cap: !o.closed && blunt(r), ...o });
  const bead = (c, r, seg = 9) => { const g = new GX.SphereGeometry(r, seg, Math.max(5, Math.round(seg * .58))); g.translate(...c); return g; };
  const ring = (R, r, rad = 5, seg = 14) => new GX.TorusGeometry(R, r, rad, seg);

  /* ───────── 材質 ───────── */
  const M = {
    gold: toon({ name: 'gold', kind: 'metal', color: PAL.gold }),
    jade: toon({ name: 'jade', kind: 'jade', color: PAL.jade }),
    glow: toon({ name: 'acc_jadeGlow', kind: 'jade', color: PAL.jade, emissive: '#0d3a2b', gloss: 60 }),
    thread: toon({ name: 'acc_thread', kind: 'silk', color: '#ffffff', thr: 0.44, spec: '#3a3a36', gloss: 18, specThr: 0.66 }),
    halo: haloMaterial(),
  };
  // 真玉質感：內部由亮（透光側）到深的柔和過渡、淡淡絮紋、蠟光 + 一點小而銳的高光（取代原本偏塑膠的霓虹綠）
  for (const m of [M.jade, M.glow]) m.fragmentShader = m.fragmentShader.replace(/#ifdef KIND_JADE[\s\S]*?#endif/, `#ifdef KIND_JADE
    float edge = pow(max(0.,1.-ndv), 1.6), sss = smoothstep(-.15, .95, dot(nV, normalize(vec3(.30,-.62,.55))));
    float vein = .5+.5*sin(vO.x*310.+2.2*sin(vO.y*270.+vO.z*150.))*sin(vO.y*240.+1.7*sin(vO.z*330.));
    vec3 dk = base*vec3(.52,.62,.64), mk = mix(base, vec3(.72,.90,.81), .50);
    c = mix(base*vec3(.92,.84,.88), dk, edge*.85);
    c = mix(c, mk, sss*(.50+.35*vein)*(1.-edge*.6));
    c *= mix(vec3(.80,.87,.90), vec3(1.), lit);
    c += vec3(.10,.12,.11)*smoothstep(.2,.95,pow(ndh,10.))*lit;
    c += vec3(.90,.95,.92)*smoothstep(.70,.78,pow(ndh, uGloss*1.7));
    c += uRim*smoothstep(.72,.92,1.-ndv)*.12;${m === M.glow ? '\n    c += base*uEmissive.g*4.6;' : ''}
  #endif`);
  // 光暈：永遠面向鏡頭的柔光片（四個頂點都在中心，於視空間展開）
  function haloMaterial() {
    return toon({ name: 'acc_halo', kind: 'cloth', transparent: true, depthWrite: false, alphaTest: 0.004, lineW: 0, rim: 0, recv: 0, opacity: 0.6, shade: '#ffffff', shade2: '#ffffff', band: '#ffffff',
      hook: { vmain: 'pView.xy += (uv-.5)*vec2(.158,.186); pView.z += .034; gl_Position = projectionMatrix * pView;',
        shade: 'float hr = length(vUv-.5)*2.; alpha = uOpacity * (hr < .38 ? mix(.08,.10,hr/.38) : hr < .52 ? mix(.10,.36,(hr-.38)/.14) : hr < .64 ? mix(.36,.20,(hr-.52)/.12) : hr < .80 ? mix(.20,.07,(hr-.64)/.16) : mix(.07,0.,min(1.,(hr-.80)/.20))); if (alpha < .004) discard; base = vec3(.305,1.,.658);' } }); // 徑向漸層直接在著色器算，不用貼圖
  }
  const C = (h, k = 1) => { const c = new GX.Color(h); return [c.r * k, c.g * k, c.b * k]; };
  const WHITE = [1, 1, 1], DARK = [0.62, 0.54, 0.50], VALLEY = [0.46, 0.36, 0.33], GROOVE = [0.50, 0.40, 0.36], RIM = [1.26, 1.38, 1.60];
  const gold = (g, skin, o = {}) => rig.add(g, M.gold, { skin, name: 'acc_gold', outlineScale: 0.7, ...o });
  const jade = (g, skin, o = {}) => rig.add(g, M.jade, { skin, name: 'acc_jade', outlineScale: 0.7, ...o });
  const glow = (g, skin, o = {}) => rig.add(g, M.glow, { skin, name: 'acc_glow', outlineScale: 0.7, ...o });

  /* ───────── 幾何小工具 ───────── */
  const LOD = 0.56; // 掃掠段數倍率（控制面數）
  const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(typeof c === 'function' ? c(i, g) : c, i * 3); g.setAttribute('color', new GX.BufferAttribute(a, 3)); return g; };
  /** 平放於 XY 平面的扁條：rx 面內半寬、rz 半厚 */
  const DS = [[1, -.30], [.60, .86], [-.60, .86], [-1, -.30]]; // 貼面用的 D 形截面：正面圓拱、背面一片
  const flat = (pts, r, { segs = 20, radial = 4, ...o } = {}) => tube(pts, r, { up: Z, segs: Math.max(3, Math.round(segs * LOD)), radial, ...(radial === 4 ? { section: (a) => DS[Math.round(a * 4) % 4] } : {}), ...o });
  /** 兩端收尖的寬度函式 */
  const taper = (w, h, a = .5) => (t) => [w * Math.pow(Math.sin(PI * clamp(t, .012, .988)), a), h * Math.pow(Math.sin(PI * clamp(t, .012, .988)), a * .6)];
  /** 起點飽滿、末端收細 */
  const tail = (w, h, e = .4) => (t) => [w * (1 - e * t) * Math.pow(clamp((1.02 - t) * 6), .5), h * Math.pow(clamp((1.02 - t) * 6), .5)];
  /** 束環：圓潤箍圈 */
  const collar = (y, r, k = .8, z = .0006, h = .0024) => xf(lathe([[r * .5, -h], [r * .97, -h * .55], [r * .97, h * .55], [r * .5, h]], [0, 0, 0], 9), { p: [0, y, z], s: [1, 1, k] });
  /** 帶縱向刻紋的雕金條：n 道細溝（正反面都有），溝線位置直接放頂點，溝底以頂點色加深 → 少面數也清晰 */
  const carved = (pts, w, h, { n = 3, segs = 36, depth = 0.24, ...o } = {}) => {
    const xs = [[1, 1], [.88, 1]]; for (let i = 0; i < n; i++) { const g = n === 1 ? .1 : lerp(.56, -.56, i / (n - 1)), e = n > 2 ? .13 : .17; xs.push([g + e, 1], [g, 0], [g - e, 1]); } xs.push([-.88, 1]);
    const bk = n > 1 ? [[1, 1], [.64, 1], [.45, 0], [.26, 1], [-.26, 1], [-.45, 0], [-.64, 1]] : [[1, 1], [.5, 1], [-.5, 1]]; // 背面簡化
    const ring = [...xs.map(([x, k]) => [x, 1, k]), ...bk.map(([x, k]) => [-x, -1, k])], m = ring.length;
    const g = tube(pts, (t) => [Math.max(w(t), 2e-5), Math.max(h(t), 2e-5)], { up: Z, segs: Math.round(segs * LOD), radial: m, section: (a) => { const [x, y, k] = ring[Math.round(a * m) % m]; return [x, y * Math.sqrt(Math.max(0, 1 - x * x)) * (1 - depth * (1 - k))]; }, ...o });
    return tint(g, (i, q) => { const [, , k] = ring[Math.round(q.attributes.uv.getX(i) * m) % m]; return k ? [1.03, 1.03, 1.03] : GROOVE; });
  };
  const spiralPts = (cx, cy, r0, r1, a0, turns, n = 14, z = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + turns * 2 * PI * t, r = lerp(r0, r1, Math.pow(t, 0.8)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]; });
  /** 刻面寶石：outline 逆時針 [[x,y]...]，h 半高，k 檯面比例。每個刻面平面法線，且有深淺色差 */
  const gem = (outline, h, k = 0.55, { back = 0.6, c = [0, 0], seed = 3, vary = 0.34 } = {}) => {
    const R = kit.rng(seed), pos = [], nor = [], col = [], a = new V3(), b = new V3(), d = new V3();
    const tri = (p, q, r, s) => { a.set(...p); b.set(...q); d.set(...r); const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); for (const v of [p, q, r]) { pos.push(...v); nor.push(n.x, n.y, n.z); col.push(s * lerp(1, .96, s), s, s); } };
    const n = outline.length;
    for (const [z, sgn] of [[h, 1], [-h * back, -1]]) for (let i = 0; i < n; i++) {
      const p = outline[i], q = outline[(i + 1) % n], P = [...p, 0], Q = [...q, 0], tp = [lerp(c[0], p[0], k), lerp(c[1], p[1], k), z], tq = [lerp(c[0], q[0], k), lerp(c[1], q[1], k), z], O = [...c, z * 1.12];
      const s1 = 1 + (R() - .5) * vary, s2 = s1 + (R() - .5) * vary * .5, s3 = 1.12 + (R() - .3) * vary;
      if (sgn > 0) { tri(P, Q, tq, s1); tri(P, tq, tp, s2); tri(tp, tq, O, s3); } else { tri(Q, P, tq, s1); tri(tq, P, tp, s2); tri(tq, tp, O, s3); }
    }
    const g = new GX.BufferGeometry(); g.setAttribute('position', new GX.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new GX.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new GX.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new GX.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex([...Array(pos.length / 3).keys()]); return g;
  };
  /** 沿表面彎貼：把局部 (x,y,z) 幾何貼到 hit(x,y)→{p,n} 的曲面（先取樣小格再內插） */
  const conform = (g0, c, half, hit, n = 6) => {
    const S = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) S.push(hit(c[0] + lerp(-half[0], half[0], i / n), c[1] + lerp(-half[1], half[1], j / n)));
    const at = (x, y) => { const u = clamp((x / half[0] * .5 + .5)) * n, v = clamp((y / half[1] * .5 + .5)) * n, i = Math.min(n - 1, u | 0), j = Math.min(n - 1, v | 0), f = u - i, h = v - j, q = (k) => [0, 1, 2].map((m) => lerp(lerp(S[j * (n + 1) + i][k][m], S[j * (n + 1) + i + 1][k][m], f), lerp(S[(j + 1) * (n + 1) + i][k][m], S[(j + 1) * (n + 1) + i + 1][k][m], f), h)); return { p: new V3(...q('p')), n: new V3(...q('n')).normalize() }; };
    const g = g0.clone(), P = g.attributes.position, N = g.attributes.normal, X = new V3(), Y = new V3();
    for (let i = 0; i < P.count; i++) { const { p, n: nn } = at(P.getX(i), P.getY(i)); X.set(0, 1, 0).cross(nn).normalize(); Y.copy(nn).cross(X); p.addScaledVector(nn, P.getZ(i)); P.setXYZ(i, p.x, p.y, p.z); const a = N.getX(i), b = N.getY(i), d = N.getZ(i); N.setXYZ(i, X.x * a + Y.x * b + nn.x * d, X.y * a + Y.y * b + nn.y * d, X.z * a + Y.z * b + nn.z * d); }
    return g;
  };
  /** 流蘇：分束凹槽 + 參差末端；stops 為由上到下的漸層 */
  const threads = (top, len, r, stops, { clumps = 8, seed = 5, neck = 0.42 } = {}) => {
    const R = kit.rng(seed), jag = Array.from({ length: clumps }, () => R()), nu = clumps * 4, nv = 6, g = [];
    const rad = (v) => r * lerp(neck, 1, Math.pow(smooth(-0.25, 1.0, v), 0.9) * 1.0), cos = Math.cos;
    const f = (a, v) => { const q = a * clumps, i = Math.floor(q) % clumps, x = Math.abs((q % 1) * 2 - 1), dip = Math.pow(x, 2.2) * lerp(0.10, 0.42, smooth(0.35, 1, v)), rr = rad(v) * (1 - dip) * (1 + 0.05 * (jag[i] - .5)); const th = -a * 2 * PI, L = len * v * (1 - (0.05 * jag[i] + 0.03 * x * x) * smooth(.5, 1, v)); return [top[0] + Math.sin(th) * rr, top[1] - L, top[2] + cos(th) * rr]; };
    g.push(kit.grid((u, v) => f(u, v), nu, nv, { closedU: true }));
    g.push(kit.grid((u, v) => { const p = f(u, 1), k = 1 - v; return [top[0] + (p[0] - top[0]) * k, p[1] + v * len * 0.045, top[2] + (p[2] - top[2]) * k]; }, nu, 1, { closedU: true }));
    g[1].attributes.uv.array.fill(1, 0); // 底面取末端顏色
    const S = stops.map(([t, c]) => [t, C(c)]), colr = (t) => { let i = 1; while (i < S.length - 1 && S[i][0] < t) i++; const [a, A] = S[i - 1], [b, B] = S[i]; return kit.lerpA(A, B, smooth(0, 1, clamp((t - a) / (b - a)))); };
    const m = merge(g); m.userData = { shade: (p, i, uv) => { const x = Math.abs(((uv[0] * clumps) % 1) * 2 - 1); return 1 - 0.55 * smooth(.45, 1, x) * smooth(0, .3, uv[1]); }, color: (p) => colr(clamp((top[1] - p[1]) / len)) }; return m;
  };
  /** 流蘇金帽：鐘形 + 三道環紋，top 為頂端 */
  const cap = (top, r, h) => merge([lathe([[r * .2, -h], [r * 1.05, -h], [r * .92, -h * .80], [r, -h * .66], [r * .82, -h * .52], [r * .55, -h * .18], [r * .05, 0]], top, 12)]);
  /** 依 Y 沿骨鏈蒙皮（硬件之間以短距離過渡） */
  const ySkin = (chain, w = 0.004) => { const ys = chain.points.map((p) => p.y); return (p) => { let i = 0; while (i < chain.bones.length - 1 && p[1] < ys[i + 1]) i++; const o = [[chain.bones[i], 1]]; const b = (j, k) => { o[0][1] = 1 - k; o.push([chain.bones[j], k]); }; if (i > 0 && ys[i] - p[1] < w) b(i - 1, .5 * (1 - (ys[i] - p[1]) / w)); else if (i < chain.bones.length - 1 && p[1] - ys[i + 1] < w) b(i + 1, .5 * (1 - (p[1] - ys[i + 1]) / w)); return o; }; };

  if (ctx.only !== 'outfit') { hairpin(); await rest(); crown(); await rest(); backPlaque(); }
  if (ctx.only === 'hair') return {};
  frog(); await rest(); beltKnot(); await rest(); const pend = jadePendant();
  return { materials: M, setGlow: pend.setGlow };

  /* ═════════ 髮簪：長針 + 雲鳳頭 + 吊飾 ═════════ */
  function hairpin() {
    // 簪軸：右側(-X)較高較前，左側尖端朝後下。局部平面 → 繞 Y 轉 yaw 後放回
    const yaw = 0.33, cy = Math.cos(yaw), z0 = -0.068, // 針從髻底纏繞處穿過（側面看：由冠後斜向後下露出一截直的針尾）
      W = (g) => xf(g, { r: [0, yaw, 0], p: [0, 0, z0] });
    const T = (u, v) => [(u / 9 - 117) / 699 / cy, (1214 - v / 9) / 699, 0], s = 1 / 9 / 699, P = (a, z = 0) => a.map(([u, v, q]) => { const p = T(u, v); p[2] = (q ?? z); return p; });
    const key = (k) => (t) => { let i = 1; while (i < k.length - 1 && k[i][0] < t) i++; const [a, A] = k[i - 1], [b, B] = k[i]; return lerp(A, B, clamp((t - a) / (b - a))) * s; };
    const parts = [];
    // 長針（直，末端收尖）
    const X = (x, y) => [x / cy, y, 0], shaft = [X(-0.066, 1.6795), X(-0.03, 1.6775), X(0.0, 1.6745), X(0.0500, 1.6690), X(0.0950, 1.6620), X(0.1375, 1.6550)];
    parts.push(tube(shaft, (t) => { const r = lerp(0.0042, 0.0037, t) * Math.pow(clamp((1 - t) / 0.16), 0.62) + 0.0002; return [r, r]; }, { segs: 12, radial: 10, up: Z }));
    // 簪身主幹：由針身長出 → 雲腹 → 上捲成鉤
    parts.push(carved(P([[770, 379], [690, 371], [600, 358], [520, 362], [440, 382], [375, 378], [332, 340], [314, 290], [318, 236], [346, 196], [388, 184], [424, 203], [436, 236], [420, 264], [399, 262]]), key([[0, 26], [.12, 25], [.25, 32], [.36, 48], [.46, 62], [.55, 58], [.66, 44], [.76, 34], [.86, 27], [.95, 18], [1, 5]]), key([[0, 26], [.2, 26], [.42, 34], [.7, 30], [.88, 22], [1, 6]]), { segs: 37, n: 3 }));
    // 鳳翅：後層大羽 + 前層兩片小羽（層疊）
    parts.push(carved(P([[352, 330, -.0012], [292, 276, -.0014], [232, 250, -.0012], [175, 233, 0], [130, 206, .0016], [94, 152, .0034]]), key([[0, 8], [.2, 62], [.42, 62], [.62, 50], [.82, 28], [1, 1]]), key([[0, 6], [.15, 22], [.4, 21], [.8, 13], [1, 2]]), { segs: 18, n: 4 }));
    parts.push(carved(P([[420, 402, .0030], [360, 366, .0040], [300, 314, .0038], [245, 282, .0034], [190, 266, .0031], [140, 246, .0034]]), key([[0, 1], [.18, 22], [.42, 40], [.62, 35], [.82, 20], [1, 1]]), key([[0, 2], [.25, 14], [.5, 17], [.8, 11], [1, 2]]), { segs: 20, n: 2 }));
    parts.push(carved(P([[344, 292, .0030], [318, 252, .0036], [276, 228, .0036], [228, 219, .0036], [180, 214, .0038]]), key([[0, 1], [.25, 16], [.5, 23], [.75, 15], [1, 1]]), key([[0, 2], [.3, 13], [.6, 13], [1, 2]]), { segs: 14, n: 1 }));
    // 下方小捲（懸掛吊飾）
    parts.push(carved(P([[390, 418, .001], [334, 396, .0016], [286, 358, .0018], [246, 334, .001], [206, 336, 0], [183, 362, 0], [193, 390, 0], [216, 389, 0], [221, 371, 0]]), key([[0, 2], [.22, 26], [.4, 27], [.6, 23], [.8, 16], [1, 7]]), key([[0, 2], [.25, 22], [.5, 22], [.78, 16], [1, 7]]), { segs: 24, n: 2 }));
    // 頸部雲芽、頂冠小捲
    parts.push(carved(P([[600, 352], [556, 326], [527, 296], [506, 284], [492, 297], [502, 311]]), key([[0, 14], [.35, 22], [.65, 16], [1, 6]]), key([[0, 22], [.5, 20], [1, 8]]), { segs: 14, n: 1 }));
    parts.push(carved(P([[384, 196, .001], [350, 178, .0016], [322, 166, .001], [304, 180, .0006], [314, 194, .0006]]), key([[0, 10], [.4, 17], [.75, 11], [1, 4]]), key([[0, 14], [.5, 16], [1, 6]]), { segs: 12, n: 1 }));
    // 針身與簪頭接合處的箍環
    const hoop = (x, y, r, w) => { const t = T(x, y); return tube([[t[0] - w, t[1] + w * .06, 0], [t[0], t[1], 0], [t[0] + w, t[1] - w * .06, 0]], (q) => { const k = r * (.80 + .2 * Math.sin(q * PI)); return [k, k]; }, { segs: 2, radial: 9, up: Z }); };
    parts.push(hoop(672, 368, 34 * s, .0016), hoop(704, 372, 31 * s, .0010), hoop(640, 363, 31 * s, .0010));
    gold(W(merge(parts)), 'head', { outlineScale: 0.85 });
    // 眼：小玉珠；雲腹玉珠
    jade(W(merge([bead([...T(352, 226).slice(0, 2), .0036], .0019, 6), bead([...T(408, 392).slice(0, 2), .0050], .0027, 7)])), 'head');

    // 吊飾
    const h = new V3(...T(196, 404)).applyAxisAngle(new V3(0, 1, 0), yaw).add(new V3(0, 0, z0)), hx = h.x, hz = h.z, A = (y) => [hx, y, hz];
    const chain = rig.chain('acc_pin', 'head', [A(1.6735), A(1.6480), A(1.5975), A(1.4860)], { stiffness: 0.07, damping: 0.08, radius: 0.047, gravity: 1, wind: 0.8 });
    const sk = ySkin(chain), [b0, b1] = chain.bones;
    gold(merge([xf(ring(.0030, .00095, 5, 10), { r: [0, .5, 0], p: A(1.6715) }), tube([A(1.669), A(1.660), A(1.648), A(1.640)], .0009, { segs: 3, radial: 5, up: Z })]), sk);
    gold(merge([lathe([[.0002, -.0044], [.0012, -.0036], [.0030, 0], [.0012, .0036], [.0002, .0044]], A(1.6632), 8), bead(A(1.6552), .0040, 10), xf(ring(.0041, .0007, 4, 12), { r: [PI / 2, 0, 0], p: A(1.6552) })]), b0);
    // 菱形玉：上下金爪
    const dy = 1.6322, dia = gem([[.0122, 0], [.0061, .0066], [0, .0132], [-.0061, .0066], [-.0122, 0], [-.0061, -.0066], [0, -.0132], [.0061, -.0066]], .0052, .50, { back: 1, seed: 11 });
    jade(xf(dia, { p: A(dy), r: [0, -.10, 0] }), b1);
    gold(merge([lathe([[.0034, -.0050], [.0030, -.0028], [.0014, 0], [.0010, .0016]], A(dy + .0148), 8), lathe([[.0010, -.0016], [.0014, 0], [.0030, .0028], [.0034, .0050]], A(dy - .0148), 8), bead(A(1.6135), .0040, 10), lathe([[.0014, -.0012], [.0026, 0], [.0014, .0012]], A(1.6183), 8), cap(A(1.6100), .0058, .0145)]), b1);
    const th = threads(A(1.5970), .1110, .0100, [[0, '#e2c288'], [.20, '#f0dbae'], [.46, '#efe9d2'], [.70, '#a6d2d1'], [1, '#62abb3']], { seed: 21, clumps: 7 });
    rig.add(th, M.thread, { skin: (p) => { const k = smooth(1.600, 1.560, p[1]); return [[b1, 1 - k], [chain.bones[2], k]]; }, name: 'acc_tassel', shade: th.userData.shade, color: th.userData.color });
  }

  /* ═════════ 髻前蓮花冠 ═════════ */
  function crown() {
    // 蓮瓣：局部 Y=瓣尖方向、+Z=外側；瓣緣有圓滾邊、中脈與側脈浮雕
    const petal = (w, h, { cup = 6, curl = .10, vein = 1, rim = .0011, th = .0016, nu = 4, nv = 7, belly = .36, inner = 0 } = {}) => {
      const W = (v) => w * (v < belly ? lerp(.60, 1, Math.sin(v / belly * PI / 2)) : Math.pow(Math.cos((v - belly) / (1 - belly) * PI / 2), 1.12) + .001);
      const f = (u, v) => { const x = (u * 2 - 1) * W(v); return [x, h * v, -cup * x * x + h * curl * Math.sin(v * PI) - h * .10 * v * v]; };
      const on = (x, v, z = 0) => { const p = f(.5 + .5 * x, v); p[2] += z; return p; }, E = (sd) => Array.from({ length: 9 }, (_, i) => on(sd, i / 8 * .995, .0004));
      // 瓣面：中脈與邊緣為深谷、瓣腹為亮面、瓣根壓暗；背面用一半密度
      const side = (k, a, b) => kit.grid((u, v) => { const p = f(u, v); p[2] += k * th / 2; return p; }, a, b, { flip: k < 0 });
      const tone = (i, q) => { const u = q.attributes.uv.getX(i), v = q.attributes.uv.getY(i), d = Math.abs(u * 2 - 1), l = Math.pow(Math.sin(PI * clamp(d * .92 + (vein ? 0 : .30), 0, 1)), .8) * lerp(.55, 1, smooth(0, .45, v)); return VALLEY.map((c) => lerp(c, 1.04, l)); };
      const g = [tint(side(1, nu, nv), tone), tint(side(-1, 2, Math.ceil(nv / 2)), [.80, .74, .70])], RD = { radial: 3, section: (a) => [[1, -.4], [0, 1], [-1, -.4]][Math.round(a * 3) % 3], cap: false, up: Z };
      for (const sd of [-1, 1]) g.push(tint(tube(E(sd), (t) => { const r = rim * (1 - .45 * Math.pow(t, 3)); return [r, r]; }, { segs: nv, radial: 5, up: Z, cap: false }), RIM));
      if (inner) for (const sd of [-1, 1]) g.push(tint(tube(Array.from({ length: 8 }, (_, i) => { const v = lerp(.10, .90, i / 7); return on(sd * lerp(.78, .50, Math.pow(i / 7, 2)) * (i === 7 ? 0 : 1), v, .0010); }), (t) => [rim * .62 * (1 - .4 * t), rim * .55], { segs: 11, ...RD }), RIM));
      if (vein) { g.push(tint(tube([on(0, .04, .0006), on(0, .35, .0010), on(0, .65, .0010), on(0, .90, .0008)], (t) => [rim * .85 * (1 - .7 * t), rim * .7], { segs: 4, ...RD }), RIM)); for (const sd of [-1, 1]) g.push(tint(tube([on(sd * .22, .06, .0006), on(sd * .50, .34, .0009), on(sd * .42, .60, .0008), on(sd * .16, .78, .0008)], (t) => [rim * .6 * (1 - .6 * t), rim * .5], { segs: 4, ...RD }), [1.1, 1.12, 1.16])); }
      return { g: merge(g), on };
    };
    const put = (g, base, tip, n) => { const d = new V3(...tip).sub(new V3(...base)).normalize(), nn = new V3(...n); nn.addScaledVector(d, -nn.dot(d)); return place(g, base, nn, d); };
    const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), out = [];
    const add = (w, b, t, n, o) => { const p = petal(w, len(b, t), o); out.push(put(p.g, b, t, n)); return p; };
    const both = (w, b, t, n, o) => { const g = petal(w, len(b, t), o).g, m = (a) => [-a[0], a[1], a[2]]; out.push(put(g, b, t, n), put(g, m(b), m(t), m(n))); };
    // 後層尖瓣（襯在主瓣間）
    both(.0062, [.0135, 1.688, -.050], [.0205, 1.7215, -.0655], [.32, .4, .85], { rim: .0008, vein: 0, nu: 4, nv: 6 });
    both(.0088, [.0215, 1.683, -.0500], [.0365, 1.7125, -.0690], [.52, .42, .74], { rim: .0010 });
    both(.0080, [.0335, 1.677, -.0590], [.0500, 1.6990, -.0840], [.72, .46, .50], { rim: .0010 });
    // 主瓣 + 水滴玉
    const mb = [0, 1.684, -.0425], mt = [0, 1.7285, -.0600], mn = [0, .36, .93], H = len(mb, mt);
    add(.0182, mb, mt, mn, { cup: 9, rim: .0014, vein: 0, nu: 6, nv: 10, belly: .40, inner: 1 });
    const drop = (w, y0, y1, n) => Array.from({ length: n }, (_, i) => { const a = -PI / 2 + i / n * 2 * PI, sy = Math.sin(a) * .5 + .5, x = Math.cos(a) * w * (sy < .42 ? 1 : 1 - .62 * Math.pow((sy - .42) / .58, 1.5)) * (Math.abs(Math.cos(a)) < 1e-6 ? 0 : 1); return [x, lerp(y0, y1, sy)]; });
    const F = (g) => put(xf(g, { p: [0, 0, .0036], r: [-.03, 0, 0] }), mb, mt, mn), gemO = drop(.0098, .0035, .0275, 14), rimO = drop(.0110, .0024, .0293, 22);
    jade(F(gem(gemO, .0052, .52, { c: [0, .0135], seed: 8 })), 'head');
    out.push(F(tint(tube(rimO.map((p) => [...p, .0004]), .00150, { segs: 26, radial: 5, up: Z, closed: true }), RIM)));
    out.push(F(bead([0, .0305, .0006], .0014, 6)));
    // 底座：貼髻前的雲紋弧帶 + 金珠
    const arc = (a, r, y) => [Math.sin(a) * r, y - Math.abs(a) * .0060, -.108 + Math.cos(a) * (r + .006)];
    out.push(tube(Array.from({ length: 13 }, (_, i) => arc(lerp(-.78, .78, i / 12), .0585, 1.6855)), (t) => { const k = Math.pow(Math.sin(clamp(t, .02, .98) * PI), .35); return [.0024 * k, .0018 * k]; }, { segs: 16, radial: 5, up: Z, cap: false }));
    for (const i of [-3, -2, -1, 1, 2, 3]) out.push(bead(arc(i * .21, .0605, 1.6885), .0019, 7));
    gold(merge(out), 'head', { outlineScale: 0.8 });
  }

  /* ═════════ 腦後鏤空金飾 ═════════ */
  function backPlaque() {
    const y0 = 1.590, cl = (shared.hair && shared.hair.backOffset) || 0.017, g = [];
    // 外框（右半，鏡射成閉合輪廓）：上寬 → 兩側尖角 → 下收成長尖
    const half = [[0, .044], [.010, .0425], [.0155, .034], [.0172, .020], [.0186, .006], [.0232, -.004], [.0205, -.013], [.0125, -.022], [.0072, -.030], [.0036, -.0375], [0, -.0430]];
    const full = (k = 1, dy = 0) => [...half.map(([x, y]) => [x * k, y * k + dy]), ...half.slice(1, -1).reverse().map(([x, y]) => [-x * k, y * k + dy])];
    // 粗框 + 內細框
    g.push(flat(full().map((p) => [...p, .0010]), [.0022, .0023], { closed: true, segs: 66, radial: 5 }));
    g.push(flat(full(.79, -.0010).map((p) => [...p, .0010]), [.0008, .0012], { closed: true, segs: 46 }));
    // 玉座後的拱形襯片（下半部鏤空，可透出髮色）
    const back = new GX.Shape(new GX.CatmullRomCurve3([[0, .0405], [.0095, .0380], [.0138, .030], [.0148, .016], [.0132, .004], [.0075, .0005], [0, -.0008], [-.0075, .0005], [-.0132, .004], [-.0148, .016], [-.0138, .030], [-.0095, .0380]].map((q) => new V3(...q, 0)), true).getSpacedPoints(26).slice(0, -1).map((q) => new GX.Vector2(q.x, q.y)));
    g.push(tint(kit.plate(back, .0024, .0007, { bevelSegments: 1 }), [.80, .73, .68]));
    // 如意捲雲（左右對稱，與框相接的鏤雕）
    for (const s of [-1, 1]) {
      const m = (a) => a.map(([x, y, z = .0016]) => [x * s, y, z]);
      g.push(flat(m([[0, -.0360], [.0024, -.0270], [.0080, -.0190], [.0142, -.0120], ...spiralPts(.0112, -.0066, .0054, .0012, -PI * .12, .92, 9, .0020)]), tail(.0014, .0016, .35), { segs: 30 }));
      g.push(flat(m([[0, -.0215], [.0032, -.0160], [.0052, -.0105], [.0040, -.0058], [.0012, -.0040]]), taper(.0013, .0015), { segs: 14 }));
      g.push(flat(m([[.0052, .0010, .0024], [.0110, .0030, .0026], [.0158, .0010, .0022], [.0205, -.0035, .0018]]), taper(.0016, .0018), { segs: 12 }));
      g.push(flat(m([[.0148, .0200, .0024], [.0128, .0290, .0028], [.0074, .0338, .0028], [.0018, .0372, .0028]]), taper(.0013, .0015), { segs: 12 }));
      g.push(bead([.0240 * s, -.004, .0022], .0023, 7));
    }
    g.push(bead([0, -.0110, .0022], .0024, 8), bead([0, -.0248, .0020], .0017, 6), bead([0, .0375, .0030], .0018, 6));
    // 玉座：雙層橢圓框
    const ov = (a, b, z, n = 16) => Array.from({ length: n }, (_, i) => { const q = i / n * 2 * PI; return [Math.cos(q) * a, .0160 + Math.sin(q) * b, z]; });
    g.push(flat(ov(.0102, .0122, .0026), [.0015, .0022], { closed: true, segs: 32, radial: 5 }));
    // 尾墜（其下另接繫繩、金珠與流蘇，見 backTassel）
    g.push(xf(lathe([[.0002, -.0062], [.0030, -.0030], [.0036, 0], [.0028, .0028], [.0010, .0048], [.0008, .0070]], [0, 0, 0], 8), { p: [0, -.0510, .0008] }), collar(-.0445, .0030, .8, .0010, .0016));
    const hit = (x, y) => { const c = Math.max(y, 1.560), q = anat.hitBack(-x, c, cl, anat.headSDF); const p = q.p.slice(); p[1] = y; const n = [q.n[0] * .6, q.n[1] * .35, q.n[2]]; return { p, n }; };
    // 背視圖局部 +X → 世界 -X（朝 -Z 看過去仍為正手系）
    const W = (q) => conform(q, [0, y0], [.026, .060], hit);
    const all = merge(g); for (let i = 0, a = all.attributes.color.array; i < a.length; i++) a[i] *= 1.16; // 背光處提亮
    gold(W(all), 'head', { outlineScale: 0.8 });
    jade(W(merge([xf(new GX.SphereGeometry(1, 18, 4, 0, 2 * PI, 0, PI / 2).rotateX(PI / 2), { s: [.0094, .0112, .0052], p: [0, .0160, .0030] })])), 'head');
    backTassel(hit(0, y0 - .0565).p);
    jade(W(merge([[-.0030, .0206, .0022, .0016, .0074], [.0024, .0112, .0009, .0009, .0076]].map(([x, y, a, b, z]) => tint(xf(new GX.CircleGeometry(1, 9), { s: [a, b, 1], p: [x, y, z], r: [0, 0, .5] }), [6.5, 1.55, 2.6])))), 'head', { outlineScale: 0 }); // 畫出的高光（背面常處於背光）
  }

  /** 腦後流蘇：接在金飾尾墜下的繫繩 → 金珠 → 鐘帽 → 金到淺青的線束。骨鏈掛在正中的後長髮鏈上，頭髮甩起時跟著浮在髮面，不會沉進去 */
  function backTassel([, yt, zt]) {
    const host = ['hair_back3_0', 'head'].find((n) => rig.map[n]);
    const P = [[yt + .001, zt], [yt - .012, zt - .0065], [yt - .034, zt - .0150], [yt - .060, zt - .0250], [yt - .097, zt - .0400]].map(([y, z]) => new V3(0, y, z)), c = curve(P); // 順著髮面向後下
    const chain = rig.chain('acc_back', host, [P[1], P[2], P[4]], { like: 'hair_L_cheek', stiffness: .18, damping: .16, radius: .008, gravity: 1, wind: .6 });
    const sk = (p) => { const k = smooth(P[0].y - .001, P[1].y, p[1]), q = smooth(P[2].y + .006, P[2].y - .012, p[1]); return k < 1 ? [['head', 1 - k], [chain.bones[0], k]] : [[chain.bones[0], 1 - q], [chain.bones[1], q]]; };
    const bend = (g) => { const A = g.attributes.position, N = g.attributes.normal, X = new V3(1, 0, 0), D = new V3(), Y = new V3(); for (let i = 0; i < A.count; i++) { const t = clamp(-A.getY(i) / (P[0].y - P[4].y)), o = c(t), T = c.tangent(t), x = A.getX(i), z = A.getZ(i); D.copy(T).cross(X); o.addScaledVector(X, x).addScaledVector(D, z); A.setXYZ(i, o.x, o.y, o.z); Y.copy(T).negate(); const a = N.getX(i), b = N.getY(i), d = N.getZ(i); N.setXYZ(i, a, Y.y * b + D.y * d, Y.z * b + D.z * d); } return g; }; // 局部座標：Y=0 為繩頂、向下為負，彎到曲線上
    const twist = (s) => tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI * 2.5 + s; return [Math.cos(a) * .0010, -.0215 * i / 8, Math.sin(a) * .0010]; }), .0010, { segs: 12, radial: 4, up: Z, cap: false });
    gold(bend(merge([twist(0), twist(PI), bead([0, -.0245, 0], .0041, 10), xf(ring(.0043, .0007, 4, 12), { r: [PI / 2, 0, 0], p: [0, -.0245, 0] }), cap([0, -.0283, 0], .0056, .0125)])), sk, { outlineScale: .7 });
    const th = threads([0, -.0395, 0], .0590, .0098, [[0, '#e2c288'], [.30, '#eedcb4'], [.62, '#dbe3d6'], [1, '#9cc9c8']], { seed: 34, clumps: 7 }), n = th.attributes.position.count, col = [], sh = [];
    for (let i = 0; i < n; i++) { const p = [0, th.attributes.position.getY(i), 0]; col.push(th.userData.color(p)); sh.push(th.userData.shade(p, i, [th.attributes.uv.getX(i), th.attributes.uv.getY(i)])); }
    rig.add(bend(th), M.thread, { skin: sk, name: 'acc_tassel', shade: (p, i) => sh[i], color: (p, i) => col[i] });
  }

  /* ═════════ 領口盤扣 ═════════ */
  function frog() {
    const c = [0, 1.3815], g = [];
    for (const s of [-1, 1]) {
      const m = (a) => a.map(([x, y, z = .0012]) => [x * s, y, z]);
      // 外圈三葉雲形、內圈杏仁環
      g.push(flat(m([[.0050, .0016], [.0110, .0060], [.0150, .0106], [.0205, .0112], [.0236, .0076], [.0300, .0066], [.0338, 0], [.0300, -.0066], [.0236, -.0076], [.0205, -.0112], [.0150, -.0106], [.0110, -.0060], [.0050, -.0016]]), [.0015, .0016], { segs: 42 }));
      g.push(flat(m([[.0060, 0, .0018], [.0140, .0034, .0022], [.0210, .0046, .0022], [.0252, .0032, .0021], [.0268, 0, .0020], [.0252, -.0032, .0021], [.0210, -.0046, .0022], [.0140, -.0034, .0022]]), [.0012, .0014], { closed: true, segs: 28 }));
      g.push(flat(m([[.0095, 0, .0020], [.0150, .0002, .0026], [.0232, 0, .0020]]), taper(.0013, .0014, .8), { segs: 10 }));
      g.push(flat(m([[.0088, .0034, .0024], [.0094, 0, .0030], [.0088, -.0034, .0024]]), [.0011, .0013], { segs: 7 }));
    }
    // 中心菱形扣座 + 小玉
    const di = (r, k) => { const s = new GX.Shape(); s.moveTo(r, 0); s.quadraticCurveTo(r * .74, r * .74 * k, 0, r * k); s.quadraticCurveTo(-r * .74, r * .74 * k, -r, 0); s.quadraticCurveTo(-r * .74, -r * .74 * k, 0, -r * k); s.quadraticCurveTo(r * .74, -r * .74 * k, r, 0); return s; };
    g.push(xf(kit.plate(di(.0090, 1.1), .0042, .0012, { curveSegments: 4, bevelSegments: 1 }), { p: [0, 0, .0026] }), xf(ring(.0047, .0010, 5, 16), { p: [0, 0, .0048] }));
    const off = shared.torso?.collarOffset ?? .0092, W = (q) => conform(q, c, [.036, .014], (x, y) => anat.hitFront(x, y, off));
    const skw = anat.bodyWeights(anat.hitFront(0, c[1], off).p), sk = () => skw;
    gold(W(merge(g)), sk, { outlineScale: 0.7 });
    jade(W(xf(bead([0, 0, 0], 1, 12), { s: [.0043, .0043, .0030], p: [0, 0, .0048] })), sk);
  }

  /* ═════════ 腰封中國結 ═════════ */
  function beltKnot() {
    const c = [-.0455, 1.1290], g = [], r = .0036;
    // 三個大環（各為一圈粗繩 + 內側細繩）
    const loop = (ang, w, h, off) => { const co = Math.cos(ang), si = Math.sin(ang), R = (x, y, z) => [x * co - y * si, x * si + y * co, z]; const L = (k, d) => [[-.0030, d - .006], [-w * .62 * k, d + h * .16], [-w * k, d + h * .52], [-w * .70 * k, d + h * (.5 + .40 * k)], [0, d + h * (.5 + .5 * k)], [w * .70 * k, d + h * (.5 + .40 * k)], [w * k, d + h * .52], [w * .62 * k, d + h * .16], [.0030, d - .006]].map(([x, y], i) => R(x, y, .0008 + (i === 0 || i === 8 ? -.0006 : 0))); g.push(flat(L(1, off), [r, r], { segs: 31, radial: 6 })); g.push(flat(L(.66, off + .0005).map((p) => [p[0], p[1], p[2] + .0004]), [.0013, .0016], { segs: 20 })); };
    loop(0, .0148, .0290, .0090); loop(PI / 2, .0136, .0290, .0100); loop(-PI / 2, .0136, .0290, .0100);
    // 對角小耳環
    for (const a of [PI / 4, -PI / 4, PI * .75, -PI * .75]) g.push(xf(ring(.0034, .0012, 4, 9), { p: [Math.sin(a) * .0135, Math.cos(a) * .0135, .0006] }));
    // 盤長編心：兩方向各 4 股，一上一下交織（45°）
    const n = 4, sp = .0050, ext = .0098, q = Math.SQRT1_2; for (const d of [0, 1]) for (let i = 0; i < n; i++) {
      const b = (i - (n - 1) / 2) * sp, pts = []; for (let k = 0; k <= 12; k++) { const a = lerp(-ext, ext, k / 12), z = .0044 + .0013 * Math.cos((a / sp + (n - 1) / 2) * PI + (i + d) * PI) - .0016 * Math.pow(Math.abs(a) / ext, 6); const [x, y] = d ? [a, b] : [b, a]; pts.push([(x - y) * q, (x + y) * q, z]); }
      g.push(flat(pts, [.0023, .0019], { segs: 15 }));
    }
    g.push(tint(xf(kit.plate([[.0124, 0], [0, .0124], [-.0124, 0], [0, -.0124]], .0050, .0012, { bevelSegments: 1 }), { p: [0, 0, .0016] }), DARK.map((v) => v * .8)));
    // 下結：束環 + 錢形圓環 + 如意心。裙部短飄帶從環中穿出，故量測飄帶前緣把環抬到其前方
    const off = .0208; let lift = 0; for (const e of rig.entries) if (e.part === 'skirt') { const P = e.g.attributes.position.array; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i] - c[0]) < .011 && P[i + 1] > 1.083 && P[i + 1] < 1.112) lift = Math.max(lift, P[i + 2]); }
    if (lift) lift = clamp(lift - anat.hitFront(c[0], 1.097, off).p[2] + .0022, 0, .010); const nRing = g.length;
    g.push(collar(-.0165, .0044, .75, .0026, .0020), collar(-.0202, .0050, .75, .0026, .0024));
    g.push(xf(ring(.0093, .0029, 6, 20), { p: [0, -.0318, .0016] }));
    g.push(xf(lathe([[.0002, 0], [.0050, 0], [.0050, .0016], [.0036, .0024], [.0002, .0026]], [0, 0, 0], 12), { r: [PI / 2, 0, 0], p: [0, -.0318, .0010] }));
    for (const a of [PI / 4, PI * .75, -PI / 4, -PI * .75]) g.push(flat([[Math.cos(a) * .0040, -.0318 + Math.sin(a) * .0040, .0016], [Math.cos(a) * .0085, -.0318 + Math.sin(a) * .0085, .0016]], [.0011, .0013], { segs: 1 }));
    g.push(flat(spiralPts(0, -.0318, .0034, .0004, 0, 1.3, 14, .0036), [.0006, .0007], { segs: 22 }));
    for (let q = nRing; q < g.length; q++) g[q].translate(0, 0, q < nRing + 1 ? lift * .4 : q < nRing + 2 ? lift * .75 : lift);
    const W = (x) => conform(x, c, [.046, .046], (a, b) => anat.hitFront(a, b, off)), skw = anat.bodyWeights(anat.hitFront(c[0], c[1], off).p), sk = () => skw;
    gold(W(merge(g)), sk, { outlineScale: 0.8 });
  }

  /** 玉佩永遠搭在裙前片的外側：物理算完後，在髖部座標中把每個節點與「該 x 處的前片剖面線」比較，
   *  落到布後就沿布面法線推回原本的間距，再換算成骨骼旋轉（不回寫物理狀態，靜止姿勢完全不變） */
  function followSkirt(chain) {
    const pan = rig.allChains.filter((c) => /^skirt_front\d+$/.test(c.name)).sort((a, b) => a.points[0].x - b.points[0].x); if (pan.length < 2) return;
    const hips = rig.map.hips, o = rig.rest.hips, m = pan[0].points.length, n = chain.bones.length, B = chain.bones.map((b) => rig.map[b]), len = B.map((_, i) => chain.points[i + 1].distanceTo(chain.points[i]));
    const G0 = pan.map((c) => c.points.map((p) => p.clone().sub(o))), GP = pan.map((c) => c.points.map(() => new V3())), pb = pan.map((c) => c.bones.map((b) => rig.map[b])), tipP = pan.map((c) => c.points[m - 1].clone().sub(c.points[m - 2]));
    const J = chain.points.map(() => new V3()), rest = chain.points.map((p) => p.clone().sub(o)), tip = chain.points[n].clone().sub(chain.points[n - 1]), line = Array.from({ length: m }, () => new V3()), hit = { d: 0, y: 0, z: 0, k: 0 };
    const inv = new GX.Matrix4(), M4 = new GX.Matrix4(), Q = new GX.Quaternion(), D = new GX.Quaternion(), par = new GX.Quaternion(), a = new V3(), b = new V3(), t1 = new V3(), t2 = new V3(), dn = new V3();
    const probe = (g, p) => { // 前片在 p.x 處的剖面線 → 有號距離（正 = 布的外側）與外法線
      let over = 0; for (let j = 0; j < m; j++) { let i = 0; while (i < g.length - 2 && g[i + 1][j].x < p.x) i++; const A = g[i][j], C = g[i + 1][j], f = (p.x - A.x) / (C.x - A.x || 1e-6); line[j].lerpVectors(A, C, clamp(f)); if (j === 1 || j === 2) over = Math.max(over, p.x - g[g.length - 1][j].x, g[0][j].x - p.x); }
      let best = 1e9; for (let j = 0; j < m - 1; j++) { const A = line[j], ty = line[j + 1].y - A.y, tz = line[j + 1].z - A.z, l = Math.hypot(ty, tz) || 1e-6, s = ((p.y - A.y) * ty + (p.z - A.z) * tz) / (l * l), q = clamp(s, j ? 0 : -9, 1), ey = p.y - A.y - ty * q, ez = p.z - A.z - tz * q, e = Math.hypot(ey, ez); if (e < best) { best = e; hit.y = tz / l; hit.z = -ty / l; hit.d = ey * hit.y + ez * hit.z; hit.k = j === m - 2 ? clamp(1 - (s - 1) * 2) : 1; } }
      hit.k *= 1 - smooth(.020, .045, over); return hit;
    };
    const pad = rest.map((p) => Math.min(probe(G0, p).d - .0008, .016)), raw = B.map(() => new GX.Quaternion()), soft = B.map(() => new GX.Quaternion()), wrote = B.map(() => null), hipY = o.y; let last = -1;
    /** 修正量不直接套用：逐節緩動、每幀限角速度，坐下時漸漸放手 → 布料剖面線換段時玉佩不會瞬移 */
    const ease = () => { const T = G.uTime.value, dt = last < 0 || T - last > .5 ? 1 : Math.max(0, T - last), k = 1 - Math.exp(-dt * 16), cap = dt >= 1 ? 9 : 8.4 * dt, w = smooth(.62, .82, hips.position.y / hipY); last = T;
      B.forEach((q, i) => { D.copy(raw[i]).invert().multiply(q.quaternion); if (w < 1) D.slerp(Q.identity(), 1 - w); const g = soft[i].angleTo(D); if (g > 1e-5) soft[i].slerp(D, Math.min(k, cap / g)); q.quaternion.copy(raw[i]).multiply(soft[i]); (wrote[i] ||= new GX.Quaternion()).copy(q.quaternion); }); };
    return () => {
      B.forEach((q, i) => { if (wrote[i]?.equals(q.quaternion)) q.quaternion.copy(raw[i]); else raw[i].copy(q.quaternion); }); // 物理沒寫入（關閉或暫停）時沿用原本的底，修正量才不會逐幀疊加
      inv.copy(hips.matrixWorld).invert(); const at = (bone, out) => out.setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inv);
      pb.forEach((bs, i) => { bs[0].updateMatrixWorld(true); bs.forEach((q, j) => at(q, GP[i][j])); GP[i][m - 1].copy(tipP[i]).applyMatrix4(bs[m - 2].matrixWorld).applyMatrix4(inv); });
      B[0].updateMatrixWorld(true); B.forEach((q, i) => at(q, J[i])); J[n].copy(tip).applyMatrix4(B[n - 1].matrixWorld).applyMatrix4(inv);
      let moved = false, lift = 0; dn.set(0, -1, 0).transformDirection(inv); par.setFromRotationMatrix(M4.multiplyMatrices(inv, B[0].parent.matrixWorld)); t1.copy(J[0]);
      const old = B.map((_, i) => J[i + 1].clone().sub(J[i]).normalize());
      for (let i = 0; i < n; i++) {
        b.copy(old[i]).multiplyScalar(len[i]).add(t1); // 上一節推開後，本節維持原方向再檢查
        if (lift > 0) { const u = (1 - probe(GP, b).k) * lift; if (u > 0) b.sub(t1).normalize().lerp(dn, u).setLength(len[i]).add(t1); } // 伸出布緣外、沒有支撐的部分自然垂下
        for (let r = 0; r < 3; r++) { const h = probe(GP, b), e = (pad[i + 1] - h.d) * h.k; if (e <= 1e-5) break; moved = true; b.y += h.y * e; b.z += h.z * e; b.sub(t1).setLength(len[i]).add(t1); }
        t2.copy(b).sub(t1).normalize(); lift = clamp(old[i].angleTo(t2) * 1.6 - .25); if (!moved) { t1.copy(b); par.setFromRotationMatrix(M4.multiplyMatrices(inv, B[i].matrixWorld)); continue; }
        Q.setFromRotationMatrix(M4.multiplyMatrices(inv, B[i].matrixWorld)); D.setFromUnitVectors(old[i], t2); Q.premultiply(D); B[i].quaternion.copy(par.invert()).multiply(Q); par.copy(Q); t1.copy(b);
      }
      ease();
    };
  }

  /* ═════════ 玉佩組 ═════════ */
  function jadePendant() {
    const yaw = 0.42, xAt = (y) => lerp(.0690, .0602, smooth(1.000, 1.120, y));
    // 垂掛曲線：量出已建好的腰封/腰帶/裙前片在此處的最前緣（沒有就用預設表），玉佩順著裙面垂下、不浮空也不穿模
    const table = [[1.150, .0895], [1.130, .0890], [1.099, .0830], [1.053, .0880], [.990, .0945], [.927, .1030], [.860, .1090], [.780, .1130]], pad = [.0046, .0046, .0068, .0112, .0112, .0118, .0125, .0140];
    const seen = table.map(() => -1);
    for (const e of rig.entries) { if (e.part !== 'torso' && e.part !== 'skirt') continue; const P = e.g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1]; if (x < .03 || x > .10 || y > 1.17 || y < .76) continue; for (let q = 0; q < table.length; q++) { const y0 = table[q][0], dx = x - xAt(y0); if (Math.abs(y - y0) < .018 && Math.abs(dx) < .022) seen[q] = Math.max(seen[q], P[i + 2] + .42 * dx); } } }
    const ks = table.map(([y, z], q) => [y, (seen[q] < 0 ? z : clamp(seen[q], z - .006, z + .014)) + pad[q]]); for (let q = 3; q < ks.length; q++) ks[q][1] = Math.max(ks[q][1], ks[q - 1][1] + .0015);
    const zc = curve(ks.map(([y, z]) => [0, y, z])), lut = Array.from({ length: 201 }, (_, i) => zc(i / 200)), zAt = (y) => { let i = 0; while (i < 199 && lut[i + 1].y > y) i++; return lerp(lut[i].z, lut[i + 1].z, clamp((lut[i].y - y) / (lut[i].y - lut[i + 1].y))); };
    const top = anat.hitFront(xAt(1.130), 1.130, .018), zr = zAt(1.130), A = (y) => [xAt(y), y, zAt(y)];
    const F = (g, y, h = .012) => { const a = A(y + h), b = A(y - h); return xf(g, { r: [Math.atan2(a[2] - b[2], a[1] - b[1]), yaw, 0], p: A(y) }); }; // 局部 → 世界（含沿裙面的俯仰）
    // 掛點在腰帶上（該高度的 body 權重 = spine），故鏈的母骨用 spine，扭腰時環與連桿才不會脫開
    const chain = rig.chain('acc_jade', 'spine', [A(1.0850), A(1.0440), A(.9420), A(.8800), A(.7800)], { stiffness: 0.05, damping: 0.10, radius: 0.016, gravity: 1.2, wind: 0.22 });
    const [b0, b1, b2, b3] = chain.bones, beltW = anat.bodyWeights(anat.hitFront(xAt(1.12), 1.12, .012).p), belt = () => beltW;
    rig.live(() => followSkirt(chain));
    // 掛扣：兩股絞繩繞過腰帶，上端向內收進帶後
    const helix = (ph) => Array.from({ length: 19 }, (_, i) => { const t = i / 18, y = lerp(.0265, -.0180, t), a = t * PI * 3 + ph, back = -.0065 * Math.pow(clamp((.20 - t) / .20), 1.6); return [Math.cos(a) * .0030, y - .004 * clamp((.12 - t) / .12), Math.sin(a) * .0020 + back + .0010]; });
    const cl = [flat(helix(0), [.0026, .0024], { segs: 21, radial: 5 }), flat(helix(PI), [.0026, .0024], { segs: 21, radial: 5 })];
    for (const s of [-1, 1]) cl.push(flat([[0, .012, .0022], [.0030 * s, .0175, .0034], ...spiralPts(.0050 * s, .0212, .0030, .0008, s > 0 ? -PI * .6 : -PI * .4, s * .85, 8, .0034)], (t) => [.0014 * (1 - .4 * t), .0014], { segs: 18 }));
    cl.push(collar(-.0150, .0062), collar(.0080, .0058)); cl.push(bead([0, .0200, .0040], .0021, 7));
    const nTop = Math.atan2(top.n[0], top.n[2]) * .75; gold(xf(merge(cl), { r: [0, nTop, 0], p: [xAt(1.130), 1.130, zr] }), belt, { outlineScale: 0.75 });
    // 圓環（雙層）
    gold(F(merge([ring(.0132, .0029, 6, 22)]), 1.0990), belt, { outlineScale: 0.8 });
    // 連桿：由腰帶權重平滑過渡到骨鏈
    const linkW = (p) => ctx.mixW(beltW, [[b0, 1]], smooth(1.088, 1.074, p[1]));
    gold(F(merge([...[-1, 1].map((s) => flat([[.0006 * s, .0140, -.0030], [.0020 * s, .0165, .0012], [.0024 * s, .0080, .0030], [.0020 * s, 0, .0016], [.0012 * s, -.0090, 0], [.0006 * s, -.0120, 0]], [.0016, .0018], { segs: 14, radial: 5 })), collar(-.0010, .0046, .9), collar(-.0095, .0038, 1)]), 1.0735), linkW, { outlineScale: 0.7 });
    jade(F(bead([0, 0, 0], .0092, 14), 1.0530), b0); gold(F(merge([collar(.0088, .0040, 1), collar(-.0088, .0040, 1)]), 1.0530), b0, { outlineScale: 0.6 });

    /* ── 玉牌：鏤雕雲邊 ── */
    const yc = .9890, k = .000128, H = [[0, 330], [58, 322], [128, 292], [184, 244], [210, 184], [213, 118], [218, 84], [246, 74], [262, 44], [246, 12], [226, 0]];
    const sym = (h) => { const r = [...h, ...h.slice(0, -1).reverse().map(([x, y]) => [x, -y])]; return [...r, ...r.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y * k]); };
    const right = H, all = sym(H), inset = sym([[0, 286], [62, 277], [120, 248], [162, 203], [180, 148], [176, 92], [163, 45], [158, 0]]), inC = curve(inset.map((p) => [...p, 0]), true);
    const jb = C(PAL.jade), jl = C(PAL.jadeLight).map((v, i) => v / jb[i]), J = (q, m = 1) => tint(q, jl.map((v) => lerp(1, v, m))), mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), DEEP = [.36, .55, .58];
    const body = [], smoothOut = new GX.CatmullRomCurve3(all.map((p) => new V3(...p, 0)), true, 'centripetal').getSpacedPoints(46).slice(0, -1).map((p) => new GX.Vector2(p.x, p.y));
    body.push(J(kit.plate(new GX.Shape(smoothOut), .0060, .0014, { bevelSegments: 1 }), .38));
    const mR = .0150; // 圓璧半徑
    for (const s of [1, -1]) { // 正反兩面都雕
      const zz = (z) => z * s, front = s > 0;
      // 凹面底：由圓璧往外由亮轉深的漸層（浮雕地子）
      const field = kit.grid((u, v) => { const p = inC(((s > 0 ? u : 1 - u) + .25) % 1), a = Math.atan2(p.y, p.x), q = Math.pow(v, .9), x = lerp(Math.cos(a) * mR, p.x, q), y = lerp(Math.sin(a) * mR, p.y, q); return [x, y, zz(.00305 + .0009 * Math.sin(v * PI))]; }, front ? 30 : 20, front ? 3 : 2, { closedU: true });
      body.push(tint(field, (i, q) => { const v = q.attributes.uv.getY(i); return v < .2 ? mix3(jl, [1, 1, 1], .35) : mix3([1, 1, 1], DEEP, smooth(.15, .85, v)); }));
      if (front) body.push(J(flat(inset.map((p) => [...p, zz(.0034)]), [.0019, .0017], { closed: true, segs: 56 }), .72));
      // 中央圓璧：微凸盤 + 環 + 雲渦
      const disc = lathe([[.0002, .0026], [.0050, .0025], [.0100, .0019], [.0140, .0008], [.0146, 0]].reverse(), [0, 0, 0], front ? 22 : 14); body.push(tint(xf(disc, { r: [s * PI / 2, 0, 0], p: [0, 0, zz(.0030)] }), (i, q) => { const r = Math.hypot(q.attributes.position.getX(i), q.attributes.position.getY(i)) / .0146; return mix3(jl, [1, 1, 1], .45 + .35 * r); }));
      body.push(J(xf(ring(mR, .0016, front ? 5 : 3, front ? 24 : 14), { p: [0, 0, zz(.0036)] }), .95));
      const dome = (p) => [p[0], p[1], zz(.0058 - .0019 * Math.pow(Math.hypot(p[0], p[1]) / .0146, 2))], WH = [4.4, 1.46, 2.15];
      for (const d of front ? [0, PI] : [0]) { // 太極雙渦
        body.push(tint(flat(spiralPts(0, 0, .0120, .0012, d + .4, -.80, 14, 0).map(dome), (t) => [.0024 * Math.pow(Math.sin(PI * clamp(Math.pow(t, .8), .01, .99)), .8), .0010], { segs: 24 }), WH));
        if (front) body.push(tint(flat(spiralPts(0, 0, .0098, .0040, d + 1.5, -.36, 8, 0).map(dome), taper(.0009, .0008), { segs: 12 }), WH));
      }
      if (front) for (const a of [-1, 1]) for (const b of [-1, 1]) { // 四角如意雲
        const m = (q) => q.map(([x, y, z]) => [x * a, y * b, zz(z)]);
        body.push(J(flat(m([[.0052, .0178, .0038], [.0062, .0222, .0043], [.0086, .0262, .0045], ...spiralPts(.0140, .0226, .0050, .0008, PI * .62, -1.12, 10, .0044)]), (t) => [.0016 * (1 - .4 * t) * Math.pow(clamp(t * 6 + .05), .6), .0016 * Math.pow(clamp(t * 6 + .05), .6)], { segs: 22 }), .80));
        body.push(J(flat(m([[.0215, .0208, .0040], [.0188, .0176, .0043], [.0180, .0125, .0043], [.0205, .0085, .0040], [.0196, .0045, .0038]]), taper(.0013, .0014), { segs: 14 }), .70));
      }
    }
    for (const a of [-1, 1]) for (const b of [-1, 1]) body.push(J(flat([[.0266 * a, .0150 * b, 0], [.0278 * a, .0116 * b, 0], ...spiralPts(.0292 * a, .0056 * b, .0046, .0010, a > 0 ? b * PI * .62 : PI - b * PI * .62, -a * b * .95, 9, 0)], (t) => [.0018 * (1 - .35 * t) * Math.pow(clamp((1.03 - t) * 6), .5) * Math.pow(clamp(t * 7 + .02), .6), lerp(.0022, .0040, clamp(t * 6))], { segs: 18, radial: 5 }), .85));
    const Fp = (g) => F(g, yc, .045); glow(Fp(merge(body)), b1, { outlineScale: 0.7 });
    // 金框：上下兩段弧，兩端收進側邊雲耳；上下金扣
    const fr = []; for (const b of [-1, 1]) {
      const arc = right.slice(0, 7).map(([x, y]) => [x * k, y * k * b, 0]);
      fr.push(flat([...arc.slice(1).reverse().map(([x, y]) => [-x, y, 0]), ...arc], (t) => [.0023 * Math.pow(Math.sin(PI * clamp(t, .02, .98)), .4), .0044], { segs: 38, radial: 5 }));
      const m = (q) => q.map(([x, y, z]) => [x, y * b, z]);
      { const z = 1; // 三瓣如意扣頭（僅正面，背面貼裙不可見）：中央葉（刻中線）+ 兩側卷鬚 + 珠
        fr.push(carved(m([[0, .0462, .0030 * z], [0, .0405, .0052 * z], [0, .0345, .0056 * z], [0, .0285, .0050 * z], [0, .0245, .0040 * z]]), (t) => .0050 * Math.pow(Math.sin(PI * clamp(Math.pow(t, 1.25) * .80 + .20)), .75) + .0002, (t) => .0022 * (1 - .5 * t), { segs: 12, n: 1 }));
        for (const a of [-1, 1]) { fr.push(flat(m([[.0010 * a, .0325, .0048 * z], [.0050 * a, .0362, .0052 * z], ...spiralPts(.0084 * a, .0392, .0030, .0008, a > 0 ? -PI * .7 : -PI * .3, a * .95, 8, .0050 * z)]), tail(.0017, .0017, .35), { segs: 18 })); }
        fr.push(bead([0, .0415 * b, .0074 * z], .0016, 6));
      }
      fr.push(collar(.0468 * b, .0060, .95, 0, .0026), collar(.0508 * b, .0044, 1, 0, .0018));
    }
    const pA = A(yc + .045), pB = A(yc - .045), tilt = Math.atan2(pA[2] - pB[2], pA[1] - pB[1]), pw = (y) => { const c = A(yc); return [c[0], c[1] + y * Math.cos(tilt), c[2] + y * Math.sin(tilt)]; }; // 玉牌軸線上的世界點 → 接到上下玉珠
    gold(merge([Fp(merge(fr)), tube([pw(.0500), A(1.0440)], .0021, { segs: 1, radial: 7, up: Z }), tube([pw(-.0500), A(.9360)], .0021, { segs: 1, radial: 7, up: Z })]), b1, { outlineScale: 0.7 });
    // 下玉珠、金帽、流蘇
    gold(F(merge([collar(.0100, .0040, 1), collar(-.0096, .0042, 1)]), .9270), b2, { outlineScale: 0.6 }); jade(F(bead([0, 0, 0], .0098, 14), .9270), b2);
    gold(cap(A(.9170), .0076, .0175), b2, { outlineScale: 0.7 });
    const th = threads([A(.9170)[0], .9050, A(.9170)[2]], .1250, .0122, [[0, '#a9d3d1'], [.35, '#8cc3c5'], [.7, '#5ba3aa'], [1, '#3f858f']], { seed: 9, clumps: 8, neck: .40 });
    { const P = th.attributes.position, a0 = A(.9170); for (let i = 0; i < P.count; i++) { const y = P.getY(i), a = A(Math.max(.78, y)), k = smooth(.902, .872, y); P.setXYZ(i, P.getX(i) + (a[0] - a0[0]) * k, y, P.getZ(i) + (a[2] - a0[2]) * k); } } // 線束順著垂掛曲線
    rig.add(th, M.thread, { skin: (p) => { const q = smooth(.900, .850, p[1]); return [[b2, 1 - q], [b3, q]]; }, name: 'acc_tassel', shade: th.userData.shade, color: th.userData.color });
    // 光暈（面向鏡頭的柔光片）
    const hq = new GX.BufferGeometry(), c0 = A(yc); hq.setAttribute('position', new GX.Float32BufferAttribute([...c0, ...c0, ...c0, ...c0], 3)); hq.setAttribute('normal', new GX.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); hq.setAttribute('uv', new GX.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); hq.setIndex([0, 1, 2, 0, 2, 3]);
    rig.add(hq, M.halo, { skin: b1, name: 'acc_halo', outline: false, cast: false, renderOrder: 5 });
    // 呼吸光：power 可由動畫/施法提高
    const e0 = new GX.Color('#0d3a2b').multiplyScalar(.5), st = { t: 0, power: 1 };
    rig.updaters.push((dt) => { st.t += dt; const p = .5 + .5 * Math.sin(st.t * 1.9), pw = st.power > 1 ? 1 + (st.power - 1) * .5 : st.power, w = (.55 + .40 * p) * pw; M.glow.uniforms.uEmissive.value.copy(e0).multiplyScalar(w); M.halo.uniforms.uOpacity.value = clamp((.26 + .18 * p) * pw, 0, 1); });
    return { setGlow: (v) => { st.power = v; } };
  }
}
